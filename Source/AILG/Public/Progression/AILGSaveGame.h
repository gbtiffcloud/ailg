// UAILGSaveGame - what the game remembers between sessions.
//
// Deliberately tiny: everything is derived from the curriculum JSON plus
// these three fields. Keeping the save format small makes it immune to
// curriculum content edits (lessons can be rewritten without breaking saves).

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "AILGSaveGame.generated.h"

UCLASS()
class AILG_API UAILGSaveGame : public USaveGame
{
	GENERATED_BODY()

public:
	/** Lesson ids the player has studied (read the knowledge fragment). */
	UPROPERTY()
	TArray<FString> StudiedLessons;

	/** Lesson ids the player has passed (cleared the self-check gate). */
	UPROPERTY()
	TArray<FString> CompletedLessons;

	/** The progression currency, earned by completing lessons. */
	UPROPERTY()
	int32 InsightPoints = 0;
};
