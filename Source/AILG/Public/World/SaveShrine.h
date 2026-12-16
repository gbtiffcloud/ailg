// ASaveShrine - a basecamp. The "save point" from the level-flow map.
//
// Why an actor and not an autosave: the map concept puts save points at specific
// places, and that is a design statement - it tells the player where the game
// thinks they are safe. An autosave-everywhere system would erase the rhythm of
// "push to the next shrine".
//
// It also solves a real problem: progression already autosaves on every change,
// but a player who wants to *stop* has no ritual for it. Touching a shrine gives
// them one, and the log line proves the write happened.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interaction/Interactable.h"
#include "SaveShrine.generated.h"

class UPointLightComponent;
class UStaticMeshComponent;

UCLASS()
class AILG_API ASaveShrine : public AActor, public IInteractable
{
	GENERATED_BODY()

public:
	ASaveShrine();

	virtual void Tick(float DeltaSeconds) override;

	/** Name shown to the player ("Basecamp: The Threshold"). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Shrine")
	FString ShrineName = TEXT("Basecamp");

	/** Light colour. Cold while unvisited, warm once it has recorded progress. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Shrine")
	FLinearColor ColdColor = FLinearColor(0.25f, 0.55f, 0.90f);

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Shrine")
	FLinearColor LitColor = FLinearColor(1.0f, 0.55f, 0.15f);

	// IInteractable
	virtual FString GetInteractionPrompt_Implementation() const override;
	virtual void Interact_Implementation(APlayerController* Controller) override;

protected:
	virtual void BeginPlay() override;

private:
	UPROPERTY(VisibleAnywhere, Category = "AILG|Shrine")
	UStaticMeshComponent* Pedestal;

	UPROPERTY(VisibleAnywhere, Category = "AILG|Shrine")
	UStaticMeshComponent* Bowl;

	UPROPERTY(VisibleAnywhere, Category = "AILG|Shrine")
	UPointLightComponent* ShrineLight;

	/** True after the player has used it this session - drives the colour. */
	bool bLit = false;

	float Pulse = 0.0f;
};
