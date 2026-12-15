// AILGGameModeBase - the game mode: who the player is, who drives input.
//
// Set as the global default in Config/DefaultEngine.ini, so every level
// (including your first hand-made test map) already runs the game.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "AILGGameModeBase.generated.h"

UCLASS()
class AILG_API AILGGameModeBase : public AGameModeBase
{
	GENERATED_BODY()

public:
	AILGGameModeBase();

protected:
	virtual void BeginPlay() override;
};
