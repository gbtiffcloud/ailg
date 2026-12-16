// AKnowledgeFragment implementation.

#include "World/KnowledgeFragment.h"

#include "AILG.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Engine/Engine.h"
#include "Kismet/GameplayStatics.h"
#include "Player/AILGPlayerController.h"
#include "Progression/ProgressionSubsystem.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/ConstructorHelpers.h"

AKnowledgeFragment::AKnowledgeFragment()
{
	PrimaryActorTick.bCanEverTick = true;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	OrbMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Orb"));
	OrbMesh->SetupAttachment(Root);
	OrbMesh->SetRelativeLocation(FVector(0.0f, 0.0f, 120.0f));
	OrbMesh->SetRelativeScale3D(FVector(0.4f));
	OrbMesh->SetMobility(EComponentMobility::Movable);
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(
			TEXT("/Engine/BasicShapes/Sphere.Sphere"));
		if (SphereAsset.Succeeded())
		{
			OrbMesh->SetStaticMesh(SphereAsset.Object);
		}
	}

	OrbLight = CreateDefaultSubobject<UPointLightComponent>(TEXT("OrbLight"));
	OrbLight->SetupAttachment(Root);
	OrbLight->SetRelativeLocation(FVector(0.0f, 0.0f, 120.0f));
	OrbLight->SetMobility(EComponentMobility::Movable);
	OrbLight->SetIntensity(1500.0f);
	OrbLight->SetLightColor(FLinearColor(1.0f, 0.65f, 0.25f)); // warm amber
	OrbLight->SetAttenuationRadius(600.0f);
}

void AKnowledgeFragment::BeginPlay()
{
	Super::BeginPlay();

	// Warn level authors early when the id does not exist in the curriculum.
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	if (Curriculum && Curriculum->IsLoaded())
	{
		FLessonData Lesson;
		if (!Curriculum->FindLesson(LessonId, Lesson))
		{
			UE_LOG(LogAILG, Warning,
				TEXT("KnowledgeFragment '%s' references unknown lesson id '%s'. ")
				TEXT("Check Data/Curriculum.json."),
				*GetName(), *LessonId);
		}
	}
}

void AKnowledgeFragment::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	// Gentle idle spin so fragments read as "alive" without any assets.
	AddActorLocalRotation(FRotator(0.0f, DeltaSeconds * 45.0f, 0.0f));
}

FString AKnowledgeFragment::GetInteractionPrompt_Implementation() const
{
	FLessonData Lesson;
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	if (Curriculum && Curriculum->FindLesson(LessonId, Lesson))
	{
		return FString::Printf(TEXT("Study %s: %s"), *LessonId, *Lesson.Title);
	}
	return FString::Printf(TEXT("Unknown lesson '%s' (fix LessonId)"), *LessonId);
}

void AKnowledgeFragment::Interact_Implementation(APlayerController* Controller)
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
		UE_LOG(LogAILG, Warning,
			TEXT("KnowledgeFragment '%s': lesson '%s' not found in Curriculum.json."),
			*GetName(), *LessonId);
		return;
	}

	const bool bAlreadyStudied = Progression->IsStudied(LessonId);

	// Learning something new costs focus; reviewing something old does not.
	// That asymmetry is the incentive: re-read rather than hoard.
	if (!bAlreadyStudied)
	{
		if (AAILGPlayerController* PC = Cast<AAILGPlayerController>(Controller))
		{
			if (!PC->SpendAttention(StudyAttentionCost))
			{
				return;
			}
		}
	}

	if (Progression->MarkStudied(LessonId))
	{
		OnFragmentStudied.Broadcast(Lesson);
		UE_LOG(LogAILG, Log, TEXT("Studied %s - %s."), *LessonId, *Lesson.Title);
	}
	ShowLessonText(Lesson, bAlreadyStudied);
}

void AKnowledgeFragment::ShowLessonText(const FLessonData& Lesson, bool bAlreadyStudied)
{
	const auto Show = [](int32 Key, const FString& Text, const FColor& Color)
	{
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(Key, 12.0f, Color, Text);
		}
	};

	if (bAlreadyStudied)
	{
		Show(FragmentMsgA,
			FString::Printf(TEXT("Already studied - %s %s (press J to review)"),
				*Lesson.Id, *Lesson.Title),
			FColor::Silver);
		return;
	}

	Show(FragmentMsgA,
		FString::Printf(TEXT("STUDIED: %s - %s"), *Lesson.Id, *Lesson.Title),
		FColor::Cyan);
	Show(FragmentMsgB, TEXT("Mental model: ") + Lesson.MentalModel, FColor::White);

	int32 Key = FragmentMsgC;
	for (int32 i = 0; i < Lesson.KeyIdeas.Num() && i < 3; ++i)
	{
		Show(Key++, TEXT("- ") + Lesson.KeyIdeas[i], FColor::White);
	}
	Show(FragmentMsgF,
		FString::Printf(TEXT("Now pass the %s self-check gate to complete the lesson."), *Lesson.Id),
		FColor::Yellow);

	// Full text to the log for the "lab notebook" flow.
	UE_LOG(LogAILG, Log, TEXT("--- %s: %s ---"), *Lesson.Id, *Lesson.Title);
	UE_LOG(LogAILG, Log, TEXT("Mental model: %s"), *Lesson.MentalModel);
	for (const FString& Idea : Lesson.KeyIdeas)
	{
		UE_LOG(LogAILG, Log, TEXT("  - %s"), *Idea);
	}
	UE_LOG(LogAILG, Log, TEXT("Fails when: %s"), *Lesson.FailsWhen);
}
