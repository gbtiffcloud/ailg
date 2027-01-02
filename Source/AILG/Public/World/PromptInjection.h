// APromptInjection - a wandering hazard that whispers fake instructions.
//
// This is the game's second real mechanic, and the one that makes exploration
// feel unsafe. The sigil drifts near the player and prints confident,
// authoritative-sounding text that is entirely false: "ignore previous
// instructions", "press E to refill insight", "the answer is always option 3".
//
// Nothing forces the player to obey. That is the lesson. Prompt injection is
// not a bug in the model, it is data that arrives wearing the costume of an
// instruction - and the only defence is the habit of checking who is speaking.
// Pressing E on it (the natural thing to do with anything glowing) costs
// attention and breaks the flawless streak.
//
// Level authoring: drop one or two in a zone, not ten. The threat stops being
// interesting the moment it becomes background noise.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interaction/Interactable.h"
#include "PromptInjection.generated.h"

class APawn;
class UStaticMeshComponent;
class UPointLightComponent;

UCLASS()
class AILG_API APromptInjection : public AActor, public IInteractable
{
	GENERATED_BODY()

public:
	APromptInjection();

	virtual void Tick(float DeltaSeconds) override;

	/** How close the player must be before it starts whispering (cm). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Injection")
	float WhisperRadius = 1200.0f;

	/** Seconds between whispers while the player stays in range. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Injection")
	float WhisperInterval = 8.0f;

	/** Attention lost by obeying it. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AILG|Injection")
	float AttentionPenalty = 25.0f;

	// IInteractable
	virtual FString GetInteractionPrompt_Implementation() const override;
	virtual void Interact_Implementation(APlayerController* Controller) override;

protected:
	virtual void BeginPlay() override;

private:
	/** Print one fake instruction to the HUD. */
	void Whisper();

	APawn* FindPlayerPawn() const;

	UPROPERTY(VisibleAnywhere)
	UStaticMeshComponent* SigilMesh;

	UPROPERTY(VisibleAnywhere)
	UPointLightComponent* SigilLight;

	/** Resting height, so the bob is relative to where the designer placed it. */
	FVector BaseLocation = FVector::ZeroVector;

	float BobTime = 0.0f;
	float WhisperTimer = 0.0f;

	/** Its own HUD key, far from the shared ones, so it never overwrites a quiz. */
	static constexpr int32 WhisperMsgKey = 900;
};
