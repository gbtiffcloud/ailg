// AMuralPanel - the tomb's goal. The "Mural" hexagon on the level-flow map.
//
// Design intent: a mural in Tomb Raider is a *reward you read*. The tomb's
// question is answered on a wall, not in a menu. Here the mural is the only
// thing in the game that will not open until the player has proven every lesson
// in the tomb - so it doubles as the completion gate and as the teaching payoff.
//
// Level authoring: set LessonIds to the lessons the mural depends on (default
// O1/O2/O3) and write MuralText. Nothing else needs wiring.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interaction/Interactable.h"
#include "MuralPanel.generated.h"

class UPointLightComponent;
class UStaticMeshComponent;

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FAILGOnMuralRevealed);

UCLASS()
class AILG_API AMuralPanel : public AActor, public IInteractable
{
	GENERATED_BODY()

public:
	AMuralPanel();

	/** Shown above the mural. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Mural")
	FString Title = TEXT("The First Model");

	/** The lessons that must all be completed before the mural opens. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Mural")
	TArray<FString> LessonIds;

	/** The mural's content: printed on screen when it opens. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Mural")
	FString MuralText = TEXT(
		"A model is not a mind. It is a shape that fits what it was shown.\n"
		"Five layers decide whether an answer can be trusted:\n"
		"what it was trained on, what it was told, what it could reach,\n"
		"what checked it, and who signed it.");

	/** Fired once, when the player reveals the mural. */
	UPROPERTY(BlueprintAssignable, Category = "AILG|Mural")
	FAILGOnMuralRevealed OnMuralRevealed;

	/** True when every LessonIds entry is completed. */
	UFUNCTION(BlueprintPure, Category = "AILG|Mural")
	bool IsUnlocked() const;

	// IInteractable
	virtual FString GetInteractionPrompt_Implementation() const override;
	virtual void Interact_Implementation(APlayerController* Controller) override;

protected:
	virtual void BeginPlay() override;

private:
	UPROPERTY(VisibleAnywhere, Category = "AILG|Mural")
	UStaticMeshComponent* Panel;

	UPROPERTY(VisibleAnywhere, Category = "AILG|Mural")
	UPointLightComponent* Wash;

	/** Colour while sealed vs when open. */
	FLinearColor SealedColor = FLinearColor(0.05f, 0.10f, 0.18f);
	FLinearColor OpenColor = FLinearColor(1.0f, 0.72f, 0.30f);

	bool bRevealed = false;
};
