// ABrazier - a fire that moves.
//
// Why this exists: in the tomb, everything is dark and every light source is
// diegetic (a fire, a shaft, a torch). A static point light reads as a lamp
// someone switched on; a light whose intensity breathes reads as fire. That
// difference is most of what makes a space feel like Tomb Raider rather than a
// test map, and it costs one Tick.
//
// The flicker is two sine waves at incommensurate frequencies plus a slow
// random walk, not Math::Rand() every frame: pure random reads as a strobing
// bulb, whereas two incommensurate sines never repeat and read as flame.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Brazier.generated.h"

class UPointLightComponent;
class UStaticMeshComponent;

UCLASS()
class AILG_API ABrazier : public AActor
{
	GENERATED_BODY()

public:
	ABrazier();

	virtual void Tick(float DeltaSeconds) override;

	/** Light intensity at rest. Candela-like units; tune per room. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	float BaseIntensity = 2600.0f;

	/** How far the flame swings, as a fraction of BaseIntensity. 0.18 = warm, 0.4 = guttering. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	float FlickerAmount = 0.18f;

	/** How fast it flickers. Fire is mostly 6-12 Hz at this scale. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	float FlickerSpeed = 9.0f;

	/** Colour at rest - firelight, not daylight. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	FLinearColor FlameColor = FLinearColor(1.0f, 0.42f, 0.12f);

	/** How far the light reaches (cm). A brazier lights its alcove, not the hall. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	float Radius = 1100.0f;

	/** Draw the emissive flame cones? Off for a wall torch that has its own mesh. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Brazier")
	bool bShowFlame = true;

protected:
	virtual void BeginPlay() override;

private:
	UPROPERTY(VisibleAnywhere, Category = "AILG|Brazier")
	UPointLightComponent* FlameLight;

	UPROPERTY(VisibleAnywhere, Category = "AILG|Brazier")
	UStaticMeshComponent* Bowl;

	/** Drives the sines. Kept per-actor so several braziers never sync up. */
	float Phase = 0.0f;

	/** Slow wander, so the flame drifts instead of oscillating in place. */
	float Wander = 0.0f;
};
