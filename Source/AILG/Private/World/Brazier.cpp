// ABrazier implementation.

#include "World/Brazier.h"

#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/ConstructorHelpers.h"

ABrazier::ABrazier()
{
	// Fire must animate, so this actor ticks every frame.
	PrimaryActorTick.bCanEverTick = true;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	// A small stone/iron bowl under the flame, so the light has a visible source.
	Bowl = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Bowl"));
	Bowl->SetupAttachment(Root);
	Bowl->SetRelativeScale3D(FVector(0.7f, 0.7f, 0.35f));
	Bowl->SetMobility(EComponentMobility::Static);
	Bowl->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CylinderAsset(
			TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
		if (CylinderAsset.Succeeded())
		{
			Bowl->SetStaticMesh(CylinderAsset.Object);
		}
	}

	FlameLight = CreateDefaultSubobject<UPointLightComponent>(TEXT("FlameLight"));
	FlameLight->SetupAttachment(Root);
	FlameLight->SetRelativeLocation(FVector(0.0f, 0.0f, 90.0f));
	// Movable: intensity and position change every frame, and static lights
	// cannot change at runtime.
	FlameLight->SetMobility(EComponentMobility::Movable);
	FlameLight->SetCastShadows(true);
	FlameLight->SetAttenuationRadius(1100.0f);
	FlameLight->SetLightColor(FLinearColor(1.0f, 0.42f, 0.12f));
	FlameLight->SetIntensity(2600.0f);
}

void ABrazier::BeginPlay()
{
	Super::BeginPlay();

	// Randomised start so a row of braziers does not pulse in lockstep - the
	// single most obvious "this is a script" tell in a firelit room.
	Phase = FMath::FRandRange(0.0f, TWO_PI);
	Wander = FMath::FRandRange(0.0f, 100.0f);

	FlameLight->SetLightColor(FlameColor);
	FlameLight->SetAttenuationRadius(Radius);
	FlameLight->SetIntensity(BaseIntensity);

	Bowl->SetVisibility(bShowFlame);
}

void ABrazier::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	Phase += DeltaSeconds;
	Wander += DeltaSeconds * 0.7f;

	// Two incommensurate sines (ratio 1 : 2.3) never repeat together, so the
	// flame never settles into a rhythm the eye can predict.
	const float Wave =
		FMath::Sin(Phase * FlickerSpeed) * 0.6f +
		FMath::Sin(Phase * FlickerSpeed * 2.3f + 1.7f) * 0.4f;

	// A slow second drift on top, which is what makes flame look like it is
	// breathing rather than vibrating.
	const float Drift = FMath::Sin(Wander * 0.31f) * 0.15f;

	const float Scale = 1.0f + (Wave * FlickerAmount) + Drift;

	FlameLight->SetIntensity(BaseIntensity * FMath::Max(Scale, 0.35f));

	// Also swing the light a few centimetres: moving shadows sell fire more than
	// intensity changes alone do.
	const FVector Offset(
		FMath::Sin(Phase * FlickerSpeed * 0.7f) * 4.0f,
		FMath::Cos(Phase * FlickerSpeed * 0.9f) * 4.0f,
		90.0f + FMath::Sin(Wander) * 6.0f);
	FlameLight->SetRelativeLocation(Offset);
}
