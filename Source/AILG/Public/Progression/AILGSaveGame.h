// UAILGSaveGame - what the game remembers between sessions.
//
// Deliberately tiny: everything is derived from the curriculum JSON plus
// these few fields. Keeping the save format small makes it immune to
// curriculum content edits (lessons can be rewritten without breaking saves).
//
// SchemaVersion exists so a future change to this struct can be detected
// instead of silently misread. Bump it whenever a field is renamed or its
// meaning changes, and handle the old value in
// UProgressionSubsystem::LoadFromDisk.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "AILGSaveGame.generated.h"

UCLASS()
class AILG_API UAILGSaveGame : public USaveGame
{
	GENERATED_BODY()

public:
	/** Bumped when this struct's meaning changes. 1 = the original v0.1 save. */
	UPROPERTY()
	int32 SchemaVersion = 1;

	/** Lesson ids the player has studied (read the knowledge fragment). */
	UPROPERTY()
	TArray<FString> StudiedLessons;

	/** Lesson ids the player has passed (cleared the self-check gate). */
	UPROPERTY()
	TArray<FString> CompletedLessons;

	/** The progression currency, earned by completing lessons. */
	UPROPERTY()
	int32 InsightPoints = 0;

	/** Consecutive gates passed without a wrong answer. */
	UPROPERTY()
	int32 CurrentStreak = 0;

	/** Best streak ever reached - the stat worth chasing. */
	UPROPERTY()
	int32 BestStreak = 0;
};
