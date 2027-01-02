// ASaveShrine implementation.

#include "World/SaveShrine.h"

#include "AILG.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "Progression/ProgressionSubsystem.h"
#include "UObject/ConstructorHelpers.h"

ASaveShrine::ASaveShrine()
{
	// It pulses, so it ticks.
	PrimaryActorTick.bCanEverTick = true;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	Pedestal = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Pedestal"));
	Pedestal->SetupAttachment(Root);
	Pedestal->SetRelativeScale3D(FVector(0.9f, 0.9f, 1.1f));
	Pedestal->SetMobility(EComponentMobility::Static);
	Pedestal->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);

	Bowl = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Bowl"));
	Bowl->SetupAttachment(Root);
	Bowl->SetRelativeLocation(FVector(0.0f, 0.0f, 120.0f));
	Bowl->SetRelativeScale3D(FVector(0.55f, 0.55f, 0.25f));
	Bowl->SetMobility(EComponentMobility::Static);

	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CylinderAsset(
			TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
		if (CylinderAsset.Succeeded())
		{
			Pedestal->SetStaticMesh(CylinderAsset.Object);
			Bowl->SetStaticMesh(CylinderAsset.Object);
		}
	}

	ShrineLight = CreateDefaultSubobject<UPointLightComponent>(TEXT("ShrineLight"));
	ShrineLight->SetupAttachment(Root);
	ShrineLight->SetRelativeLocation(FVector(0.0f, 0.0f, 150.0f));
	ShrineLight->SetMobility(EComponentMobility::Movable);
	ShrineLight->SetAttenuationRadius(700.0f);
	ShrineLight->SetIntensity(1200.0f);
	ShrineLight->SetLightColor(ColdColor);
}

void ASaveShrine::BeginPlay()
{
	Super::BeginPlay();
	ShrineLight->SetLightColor(bLit ? LitColor : ColdColor);
}

void ASaveShrine::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	// A slow breath rather than a flicker: this light is safe, not fire.
	Pulse += DeltaSeconds;
	const float Breath = 0.75f + 0.25f * FMath::Sin(Pulse * 1.4f);
	ShrineLight->SetIntensity((bLit ? 1800.0f : 1200.0f) * Breath);
}

FString ASaveShrine::GetInteractionPrompt_Implementation() const
{
	return FString::Printf(TEXT("Rest at %s (saves your progress)"), *ShrineName);
}

void ASaveShrine::Interact_Implementation(APlayerController* Controller)
{
	UProgressionSubsystem* Progression = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UProgressionSubsystem>()
		: nullptr;

	const bool bSaved = Progression && Progression->SaveNow();

	bLit = true;
	ShrineLight->SetLightColor(LitColor);

	if (GEngine)
	{
		// Built as an FString first: a ternary mixing FString and TEXT("...")
		// does not resolve to a common type and fails to compile.
		FString Message;
		if (bSaved)
		{
			Message = FString::Printf(
				TEXT("%s: progress recorded. %d lessons known, %d proven."),
				*ShrineName,
				Progression->GetStudiedLessons().Num(),
				Progression->GetCompletedLessons().Num());
		}
		else
		{
			Message = TEXT("The shrine is cold - progress could not be written.");
		}
		GEngine->AddOnScreenDebugMessage(307, 6.0f, bSaved ? FColor::Green : FColor::Red, Message);
	}

	UE_LOG(LogAILG, Log, TEXT("Shrine '%s' used. Save %s."),
		*ShrineName, bSaved ? TEXT("succeeded") : TEXT("failed"));
}
