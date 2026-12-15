// AAILGPlayerController implementation.
//
// Input strategy (v0.1): raw key binding, no assets. See the header comment
// and Docs/ARCHITECTURE.md for the Enhanced Input upgrade path.

#include "Player/AILGPlayerController.h"

#include "AILG.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Interaction/Interactable.h"
#include "Player/AILGCharacter.h"
#include "Progression/ProgressionSubsystem.h"
#include "World/SelfCheckGate.h"

#include "Engine/Engine.h"
#include "Components/InputComponent.h"
#include "GameFramework/Character.h"
#include "InputCoreTypes.h"
#include "Math/NumericLimits.h"

AAILGPlayerController::AAILGPlayerController()
{
	PrimaryActorTick.bCanEverTick = true;
}

void AAILGPlayerController::BeginPlay()
{
	Super::BeginPlay();

	ShowMessage(MsgControls,
		TEXT("AILG - WASD move | Mouse look | Space jump | E interact | 1/2/3 answer | J journal"),
		0.0f, FColor::Silver);
}

void AAILGPlayerController::SetupInputComponent()
{
	Super::SetupInputComponent();
	if (!InputComponent)
	{
		return;
	}

	// Held movement keys set flags; movement is applied in Tick.
	InputComponent->BindKey(EKeys::W, IE_Pressed, this, &AAILGPlayerController::OnForwardPressed);
	InputComponent->BindKey(EKeys::W, IE_Released, this, &AAILGPlayerController::OnForwardReleased);
	InputComponent->BindKey(EKeys::S, IE_Pressed, this, &AAILGPlayerController::OnBackPressed);
	InputComponent->BindKey(EKeys::S, IE_Released, this, &AAILGPlayerController::OnBackReleased);
	InputComponent->BindKey(EKeys::A, IE_Pressed, this, &AAILGPlayerController::OnLeftPressed);
	InputComponent->BindKey(EKeys::A, IE_Released, this, &AAILGPlayerController::OnLeftReleased);
	InputComponent->BindKey(EKeys::D, IE_Pressed, this, &AAILGPlayerController::OnRightPressed);
	InputComponent->BindKey(EKeys::D, IE_Released, this, &AAILGPlayerController::OnRightReleased);

	InputComponent->BindKey(EKeys::SpaceBar, IE_Pressed, this, &AAILGPlayerController::OnJumpPressed);
	InputComponent->BindKey(EKeys::SpaceBar, IE_Released, this, &AAILGPlayerController::OnJumpReleased);

	InputComponent->BindKey(EKeys::E, IE_Pressed, this, &AAILGPlayerController::OnInteractPressed);
	InputComponent->BindKey(EKeys::J, IE_Pressed, this, &AAILGPlayerController::OnJournalPressed);

	// Quiz answer keys (fall through harmlessly when no gate is active).
	InputComponent->BindKey(EKeys::One, IE_Pressed, this, &AAILGPlayerController::OnAnswer1Pressed);
	InputComponent->BindKey(EKeys::Two, IE_Pressed, this, &AAILGPlayerController::OnAnswer2Pressed);
	InputComponent->BindKey(EKeys::Three, IE_Pressed, this, &AAILGPlayerController::OnAnswer3Pressed);
}

void AAILGPlayerController::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	// ---- Mouse look (polled: works without any input assets) ----
	float MouseX = 0.0f, MouseY = 0.0f;
	GetInputMouseDelta(MouseX, MouseY);
	AddYawInput(MouseX);
	AddPitchInput(-MouseY);

	// ---- Movement from held keys ----
	if (APawn* Pawn = GetPawn())
	{
		const float Forward = (bHoldingForward ? 1.0f : 0.0f) - (bHoldingBack ? 1.0f : 0.0f);
		const float Right = (bHoldingRight ? 1.0f : 0.0f) - (bHoldingLeft ? 1.0f : 0.0f);
		if (!FMath::IsNearlyZero(Forward) || !FMath::IsNearlyZero(Right))
		{
			const FRotator YawOnly(0.0f, GetControlRotation().Yaw, 0.0f);
			Pawn->AddMovementInput(YawOnly.Vector(), Forward);
			Pawn->AddMovementInput(FRotationMatrix(YawOnly).GetUnitAxis(EAxis::Y), Right);
		}
	}

	UpdateNearestInteractable();
}

// ---- Movement flag handlers (thin wrappers for BindKey) ----

void AAILGPlayerController::OnForwardPressed() { bHoldingForward = true; }
void AAILGPlayerController::OnForwardReleased() { bHoldingForward = false; }
void AAILGPlayerController::OnBackPressed() { bHoldingBack = true; }
void AAILGPlayerController::OnBackReleased() { bHoldingBack = false; }
void AAILGPlayerController::OnLeftPressed() { bHoldingLeft = true; }
void AAILGPlayerController::OnLeftReleased() { bHoldingLeft = false; }
void AAILGPlayerController::OnRightPressed() { bHoldingRight = true; }
void AAILGPlayerController::OnRightReleased() { bHoldingRight = false; }

void AAILGPlayerController::OnJumpPressed()
{
	if (ACharacter* Ch = Cast<ACharacter>(GetPawn()))
	{
		Ch->Jump();
	}
}

void AAILGPlayerController::OnJumpReleased()
{
	if (ACharacter* Ch = Cast<ACharacter>(GetPawn()))
	{
		Ch->StopJumping();
	}
}

// ---- Interaction ----

void AAILGPlayerController::UpdateNearestInteractable()
{
	APawn* Pawn = GetPawn();
	UWorld* World = GetWorld();
	if (!Pawn || !World)
	{
		return;
	}

	// Sweep everything around the player, keep the closest interactable.
	FCollisionObjectQueryParams ObjectQuery;
	ObjectQuery.AddObjectTypesToQuery(ECC_WorldStatic);
	ObjectQuery.AddObjectTypesToQuery(ECC_WorldDynamic);

	TArray<FOverlapResult> Overlaps;
	World->OverlapMultiByObjectType(
		Overlaps,
		Pawn->GetActorLocation(),
		FQuat::Identity,
		ObjectQuery,
		FCollisionShape::MakeSphere(InteractionRadius));

	AActor* Best = nullptr;
	float BestDistSq = TNumericLimits<float>::Max();
	for (const FOverlapResult& Hit : Overlaps)
	{
		AActor* Actor = Hit.GetActor();
		if (!Actor || !Actor->Implements<UInteractable>())
		{
			continue;
		}
		const float DistSq = FVector::DistSquared(Actor->GetActorLocation(), Pawn->GetActorLocation());
		if (DistSq < BestDistSq)
		{
			BestDistSq = DistSq;
			Best = Actor;
		}
	}

	FocusedActor = Best;
	if (Best)
	{
		ShowMessage(MsgPrompt,
			FString(TEXT("[E] ")) + IInteractable::Execute_GetInteractionPrompt(Best),
			0.0f, FColor::Yellow);
	}
	else
	{
		ShowMessage(MsgPrompt, FString(), 0.0f, FColor::Yellow);
	}
}

void AAILGPlayerController::OnInteractPressed()
{
	AActor* Target = FocusedActor.Get();
	if (!Target)
	{
		return;
	}

	// Remember gates so the 1/2/3 answer keys keep working after E.
	if (ASelfCheckGate* Gate = Cast<ASelfCheckGate>(Target))
	{
		ActiveGate = Gate;
	}
	IInteractable::Execute_Interact(Target, this);
}

void AAILGPlayerController::OnAnswerKey(int32 AnswerIndex)
{
	if (ASelfCheckGate* Gate = ActiveGate.Get())
	{
		Gate->SubmitAnswer(AnswerIndex);
	}
}

void AAILGPlayerController::OnAnswer1Pressed() { OnAnswerKey(0); }
void AAILGPlayerController::OnAnswer2Pressed() { OnAnswerKey(1); }
void AAILGPlayerController::OnAnswer3Pressed() { OnAnswerKey(2); }

// ---- Journal ----

void AAILGPlayerController::OnJournalPressed()
{
	ShowJournal();
}

void AILGPlayerController::ShowJournal()
{
	const UGameInstance* GI = GetGameInstance();
	if (!GI)
	{
		return;
	}
	const UCurriculumSubsystem* Curriculum = GI->GetSubsystem<UCurriculumSubsystem>();
	const UProgressionSubsystem* Progression = GI->GetSubsystem<UProgressionSubsystem>();
	if (!Curriculum || !Progression)
	{
		return;
	}

	ShowMessage(MsgPrompt, FString(), 0.0f, FColor::Yellow); // clear the prompt line
	ShowMessage(MsgLessonA,
		FString::Printf(TEXT("LAB NOTEBOOK - %d insight points"),
			Progression->GetInsightPoints()),
		10.0f, FColor::Cyan);

	// The notebook mirrors the KB's own advice: keep a running log of what you
	// asked, what came back, and what surprised you.
	int32 Line = 0;
	for (const FModuleData& Module : Curriculum->GetModules())
	{
		for (const FLessonData& Lesson : Module.Lessons)
		{
			const bool bStudied = Progression->IsStudied(Lesson.Id);
			const bool bDone = Progression->IsCompleted(Lesson.Id);
			if (!bStudied && !bDone)
			{
				continue; // not yet discovered
			}
			const FString Status = bDone ? TEXT("[x]") : TEXT("[ ]");
			const FString Line2 = FString::Printf(TEXT("%s %s %s"),
				*Status, *Lesson.Id, *Lesson.Title);
			ShowMessage(MsgLessonB + Line, Line2, 10.0f,
				bDone ? FColor::Green : FColor::White);

			if (bDone)
			{
				UE_LOG(LogAILG, Log, TEXT("%s | %s | %s"),
					*Lesson.Id, *Lesson.Title, *Lesson.MentalModel);
			}
			if (++Line > 40)
			{
				return; // screen space guard
			}
		}
	}
}

// ---- Console commands ----

void AAILGPlayerController::AILGCompleteLesson(const FString& LessonId)
{
	if (UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr)
	{
		Progression->MarkStudied(LessonId);
		if (Progression->CompleteLesson(LessonId))
		{
			ShowMessage(MsgFlash,
				FString::Printf(TEXT("Lesson %s force-completed (console)."), *LessonId),
				6.0f, FColor::Green);
		}
		else
		{
			ShowMessage(MsgFlash,
				FString::Printf(TEXT("Lesson %s was already completed."), *LessonId),
				6.0f, FColor::Silver);
		}
	}
}

void AAILGPlayerController::AILGReset()
{
	if (UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr)
	{
		Progression->ResetProgress();
		ShowMessage(MsgFlash, TEXT("Progress wiped."), 6.0f, FColor::Orange);
	}
}

void AILGPlayerController::AILGJournal()
{
	ShowJournal();
}

void AILGPlayerController::AILGAnswer(int32 OptionNumber)
{
	OnAnswerKey(OptionNumber - 1);
}

// ---- On-screen helpers ----

void AAILGPlayerController::ShowMessage(int32 Key, const FString& Text, float Duration, const FColor& Color)
{
	if (GEngine)
	{
		GEngine->AddOnScreenDebugMessage(Key, Duration, Color, Text);
	}
}
