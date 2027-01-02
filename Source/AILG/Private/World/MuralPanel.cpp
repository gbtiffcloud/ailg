// AMuralPanel implementation.

#include "World/MuralPanel.h"

#include "AILG.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Engine/Engine.h"
#include "Progression/ProgressionSubsystem.h"
#include "UObject/ConstructorHelpers.h"

AMuralPanel::AMuralPanel()
{
	PrimaryActorTick.bCanEverTick = false;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	// A slab wide enough to read as a carved wall panel, not a sign.
	Panel = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Panel"));
	Panel->SetupAttachment(Root);
	Panel->SetRelativeScale3D(FVector(0.35f, 6.0f, 4.0f));
	Panel->SetMobility(EComponentMobility::Static);
	Panel->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(
			TEXT("/Engine/BasicShapes/Cube.Cube"));
		if (CubeAsset.Succeeded())
		{
			Panel->SetStaticMesh(CubeAsset.Object);
		}
	}

	// A wash light lets the mural change state visually: cold and low while
	// sealed, warm and bright once earned. State must be readable without UI.
	Wash = CreateDefaultSubobject<UPointLightComponent>(TEXT("Wash"));
	Wash->SetupAttachment(Root);
	Wash->SetRelativeLocation(FVector(-160.0f, 0.0f, 120.0f));
	Wash->SetMobility(EComponentMobility::Movable);
	Wash->SetAttenuationRadius(1400.0f);
	Wash->SetIntensity(600.0f);
	Wash->SetLightColor(SealedColor);

	// Default dependency set: the three Orientation lessons of this tomb.
	LessonIds = { TEXT("O1"), TEXT("O2"), TEXT("O3") };
}

void AMuralPanel::BeginPlay()
{
	Super::BeginPlay();

	// Curl in the light to the sealed/open state, including when a returning
	// player has already proven everything.
	bRevealed = IsUnlocked();
	Wash->SetLightColor(bRevealed ? OpenColor : SealedColor);
	Wash->SetIntensity(bRevealed ? 2600.0f : 600.0f);
}

bool AMuralPanel::IsUnlocked() const
{
	const UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr;
	if (!Progression)
	{
		return false;
	}

	for (const FString& LessonId : LessonIds)
	{
		if (!Progression->IsCompleted(LessonId))
		{
			return false;
		}
	}
	return LessonIds.Num() > 0;
}

FString AMuralPanel::GetInteractionPrompt_Implementation() const
{
	if (IsUnlocked())
	{
		return FString::Printf(TEXT("Read the mural: %s"), *Title);
	}
	return FString::Printf(TEXT("The mural is sealed. Prove: %s"), *FString::Join(LessonIds, TEXT(", ")));
}

void AMuralPanel::Interact_Implementation(APlayerController* Controller)
{
	if (!IsUnlocked())
	{
		// Say exactly what is missing: a locked thing that will not explain
		// itself is the most common way a puzzle becomes a walkthrough search.
		if (GEngine)
		{
			GEngine->AddOnScreenDebugMessage(
				308, 8.0f, FColor::Silver,
				FString::Printf(TEXT("Sealed until you have proven: %s"),
					*FString::Join(LessonIds, TEXT(", "))));
		}
		return;
	}

	bRevealed = true;
	Wash->SetLightColor(OpenColor);
	Wash->SetIntensity(2600.0f);

	// The mural text goes to the HUD in one message and to the log in full, so
	// the player can read it back later (the same principle as the lab notebook).
	if (GEngine)
	{
		GEngine->AddOnScreenDebugMessage(308, 20.0f, FColor::Yellow,
			FString::Printf(TEXT("MURAL: %s"), *Title));
		GEngine->AddOnScreenDebugMessage(309, 20.0f, FColor::White, MuralText);
	}

	UE_LOG(LogAILG, Log, TEXT("Mural '%s' revealed. Contents: %s"), *Title, *MuralText);
	OnMuralRevealed.Broadcast();
}
