// IInteractable - the contract for anything the player can press E on.
//
// Both knowledge fragments and self-check gates implement this. The player
// controller finds the nearest interactable in range and shows its prompt;
// Blueprint widgets or level scripts can also call these functions.

#pragma once

#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "Interactable.generated.h"

UINTERFACE(MinimalAPI, BlueprintType)
class UInteractable : public UInterface
{
	GENERATED_BODY()
};

class AILG_API IInteractable
{
	GENERATED_BODY()

public:
	/** Short text shown while the player is in range ("Study L02: ..."). */
	UFUNCTION(BlueprintNativeEvent, BlueprintCallable, Category = "AILG|Interaction")
	FString GetInteractionPrompt() const;

	/** Called when the player presses the interact key. */
	UFUNCTION(BlueprintNativeEvent, BlueprintCallable, Category = "AILG|Interaction")
	void Interact(APlayerController* Controller);
};
