// ASelfCheckGate implementation.

#include "World/SelfCheckGate.h"

#include "AILG.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Engine/Engine.h"
#include "Player/AILGPlayerController.h"
#include "Progression/ProgressionSubsystem.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/ConstructorHelpers.h"

ASelfCheckGate::ASelfCheckGate()
{
	PrimaryActorTick.bCanEverTick = false;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	Wall = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Wall"));
	Wall->SetupAttachment(Root);
	// A wall-shaped blocker by default (50cm thick, 8m wide, 8m tall).
	// Scale it in the level editor to fit your corridor.
	Wall->SetRelativeScale3D(FVector(0.5f, 8.0f, 8.0f));
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(
			TEXT("/Engine/BasicShapes/Cube.Cube"));
		if (CubeAsset.Succeeded())
		{
			Wall->SetStaticMesh(CubeAsset.Object);
		}
	}

	GateLight = CreateDefaultSubobject<UPointLightComponent>(TEXT("GateLight"));
	GateLight->SetupAttachment(Root);
	GateLight->SetRelativeLocation(FVector(0.0f, 0.0f, 250.0f));
	GateLight->SetIntensity(3000.0f);
	GateLight->SetLightColor(FLinearColor::Red); // sealed
	GateLight->SetAttenuationRadius(900.0f);
}

void ASelfCheckGate::BeginPlay()
{
	Super::BeginPlay();

	if (IsPassed())
	{
		// Already completed in a previous session: open silently.
		Wall->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		Wall->SetHiddenInGame(true);
		GateLight->SetLightColor(FLinearColor::Green);
		GateLight->SetIntensity(500.0f);
	}
	else
	{
		const UCurriculumSubsystem* Curriculum = GetGameInstance()
			? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
			: nullptr;
		if (Curriculum && Curriculum->IsLoaded())
		{
			FLessonData Lesson;
			if (!Curriculum->FindLesson(LessonId, Lesson))
			{
				UE_LOG(LogAILG, Warning,
					TEXT("SelfCheckGate '%s' references unknown lesson id '%s'."),
					*GetName(), *LessonId);
			}
		}
	}
}

bool ASelfCheckGate::IsPassed() const
{
	const UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr;
	return Progression && Progression->IsCompleted(LessonId);
}

FString ASelfCheckGate::GetInteractionPrompt_Implementation() const
{
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	const UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr;

	FLessonData Lesson;
	if (!Curriculum || !Curriculum->FindLesson(LessonId, Lesson))
	{
		return FString::Printf(TEXT("Unknown lesson '%s' (fix LessonId)"), *LessonId);
	}
	if (Progression && Progression->IsCompleted(LessonId))
	{
		return FString::Printf(TEXT("%s passed - the way is open."), *LessonId);
	}
	if (Progression && !Progression->IsStudied(LessonId))
	{
		return FString::Printf(
			TEXT("The %s gate is sealed. Find its knowledge fragment first."), *LessonId);
	}
	return FString::Printf(TEXT("Attempt the %s self-check: %s"), *LessonId, *Lesson.Title);
}

void ASelfCheckGate::Interact_Implementation(APlayerController* Controller)
{
	UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr;
	if (!Curriculum || !Progression)
	{
		return;
	}

	FLessonData Lesson;
	if (!Curriculum->FindLesson(LessonId, Lesson))
	{
		return;
	}

	const auto Show = [](int32 Key, const FString& Text, const FColor& Color, float Time = 8.0f)
	{
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(Key, Time, Color, Text);
		}
	};

	if (Progression->IsCompleted(LessonId))
	{
		Show(GateMsgFlash, TEXT("Passed - the way is open."), FColor::Silver);
		return;
	}
	if (!Progression->IsStudied(LessonId))
	{
		Show(GateMsgFlash,
			FString::Printf(
				TEXT("Sealed. Study the %s knowledge fragment first (glowing orb)."), *LessonId),
			FColor::Red);
		return;
	}
	if (!Progression->IsUnlocked(LessonId))
	{
		// Prereqs are the world-gating rule: show exactly what is missing.
		FString Missing;
		for (const FString& Prereq : Lesson.Prereqs)
		{
			if (!Progression->IsCompleted(Prereq))
			{
				Missing += (Missing.IsEmpty() ? TEXT("") : TEXT(", ")) + Prereq;
			}
		}
		Show(GateMsgFlash,
			FString::Printf(TEXT("Locked. Complete first: %s"), *Missing),
			FColor::Red);
		return;
	}
	if (Lesson.SelfChecks.Num() == 0)
	{
		Show(GateMsgFlash,
			FString::Printf(
				TEXT("%s has no questions in Curriculum.json - ask a builder to add selfChecks."),
				*LessonId),
			FColor::Red);
		return;
	}

	// Opening a self-check costs focus. This is the moment the attention meter
	// stops being decoration and starts refusing to let you grind.
	if (AAILGPlayerController* PC = Cast<AAILGPlayerController>(Controller))
	{
		if (!PC->SpendAttention(QuizAttentionCost))
		{
			return;
		}
	}

	StartQuiz();
}

void ASelfCheckGate::StartQuiz()
{
	bQuizActive = true;
	bFlawless = true;
	CurrentQuestionIndex = 0;
	HintedWrongIndex = INDEX_NONE;
	ShowCurrentQuestion();
}

void ASelfCheckGate::RevealHint()
{
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	FLessonData Lesson;
	if (!Curriculum || !Curriculum->FindLesson(LessonId, Lesson)
		|| !Lesson.SelfChecks.IsValidIndex(CurrentQuestionIndex))
	{
		return;
	}

	const FSelfCheckQuestion& Q = Lesson.SelfChecks[CurrentQuestionIndex];

	// Remove the first wrong option. With three options this turns the question
	// into a coin flip; with two it gives the answer away, which is why hints
	// cost something real.
	HintedWrongIndex = INDEX_NONE;
	for (int32 i = 0; i < Q.Options.Num(); ++i)
	{
		if (i != Q.CorrectIndex)
		{
			HintedWrongIndex = i;
			break;
		}
	}

	ShowCurrentQuestion();
}

void ASelfCheckGate::ShowCurrentQuestion()
{
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	FLessonData Lesson;
	if (!Curriculum || !Curriculum->FindLesson(LessonId, Lesson)
		|| !Lesson.SelfChecks.IsValidIndex(CurrentQuestionIndex))
	{
		bQuizActive = false;
		return;
	}

	const FSelfCheckQuestion& Q = Lesson.SelfChecks[CurrentQuestionIndex];
	const auto Show = [](int32 Key, const FString& Text, const FColor& Color)
	{
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(Key, 0.0f, Color, Text);
		}
	};

	Show(GateMsgTitle,
		FString::Printf(TEXT("SELF-CHECK %s - Question %d/%d (keys 1/2/3, H hint)"),
			*LessonId, CurrentQuestionIndex + 1, Lesson.SelfChecks.Num()),
		FColor::Cyan);
	Show(GateMsgQuestion, Q.Question, FColor::White);

	// Build the display order: everything except the option a hint removed.
	// Keeping this list (rather than renumbering the data) means the curriculum
	// JSON is never mutated to support a UI decision.
	DisplayedOptionIndices.Reset();
	for (int32 i = 0; i < Q.Options.Num(); ++i)
	{
		if (i != HintedWrongIndex)
		{
			DisplayedOptionIndices.Add(i);
		}
	}

	static constexpr int32 OptionKeys[3] = { GateMsgOptA, GateMsgOptB, GateMsgOptC };
	for (int32 i = 0; i < DisplayedOptionIndices.Num() && i < 3; ++i)
	{
		Show(OptionKeys[i],
			FString::Printf(TEXT("[%d] %s"), i + 1, *Q.Options[DisplayedOptionIndices[i]]),
			FColor::Yellow);
	}

	// A hint shrinks the list, so clear whatever line is now unused.
	for (int32 i = DisplayedOptionIndices.Num(); i < 3; ++i)
	{
		Show(OptionKeys[i], FString(), FColor::Yellow);
	}
}

void ASelfCheckGate::ClearQuizText()
{
	const auto Clear = [](int32 Key)
	{
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(Key, 0.0f, FColor::White, FString());
		}
	};
	Clear(GateMsgTitle);
	Clear(GateMsgQuestion);
	Clear(GateMsgOptA);
	Clear(GateMsgOptB);
	Clear(GateMsgOptC);
	Clear(GateMsgFeedback);
}

void ASelfCheckGate::SubmitAnswer(int32 AnswerIndex)
{
	if (!bQuizActive)
	{
		return;
	}

	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	FLessonData Lesson;
	if (!Curriculum || !Curriculum->FindLesson(LessonId, Lesson)
		|| !Lesson.SelfChecks.IsValidIndex(CurrentQuestionIndex))
	{
		bQuizActive = false;
		return;
	}

	const FSelfCheckQuestion& Q = Lesson.SelfChecks[CurrentQuestionIndex];
	const auto Show = [](int32 Key, const FString& Text, const FColor& Color, float Time = 0.0f)
	{
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(Key, Time, Color, Text);
		}
	};

	// The pressed key is a *display* position; map it back to the real option.
	if (!DisplayedOptionIndices.IsValidIndex(AnswerIndex))
	{
		return;
	}
	const int32 OptionIndex = DisplayedOptionIndices[AnswerIndex];

	if (OptionIndex == Q.CorrectIndex)
	{
		Show(GateMsgFeedback, TEXT("Correct! ") + Q.Explanation, FColor::Green);

		++CurrentQuestionIndex;
		HintedWrongIndex = INDEX_NONE;
		if (CurrentQuestionIndex >= Lesson.SelfChecks.Num())
		{
			PassGate();
		}
		else
		{
			// Small delay would be nicer; v0.1 shows the next question instantly.
			ShowCurrentQuestion();
		}
	}
	else
	{
		bFlawless = false;
		Show(GateMsgFeedback,
			TEXT("Not quite: ") + Q.Explanation + TEXT(" (try again - streak lost)"),
			FColor::Red);
		// Question stays up; the player retries with 1/2/3.
	}
}

void ASelfCheckGate::PassGate()
{
	bQuizActive = false;
	ClearQuizText();

	int32 Streak = 0;
	if (UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr)
	{
		// NoteGateResult runs first so the streak bonus is already applied when
		// CompleteLesson works out the award.
		Progression->NoteGateResult(bFlawless);
		Streak = Progression->GetCurrentStreak();
		Progression->CompleteLesson(LessonId);
	}

	Wall->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Wall->SetHiddenInGame(true);
	GateLight->SetLightColor(FLinearColor::Green);
	GateLight->SetIntensity(500.0f);

	if (GEngine)
	{
		const FString StreakText = Streak > 1
			? FString::Printf(TEXT(" Flawless streak: %d."), Streak)
			: FString();
		GEngine->AddOnScreenDebugMessage(GateMsgFlash, 10.0f, FColor::Green,
			FString::Printf(TEXT("PASSED %s - insight gained, the way opens."), *LessonId) + StreakText);
	}

	OnGatePassed.Broadcast(LessonId);
	UE_LOG(LogAILG, Log, TEXT("Gate passed for %s (flawless streak %d)."), *LessonId, Streak);
}
