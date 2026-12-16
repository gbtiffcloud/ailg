// UProgressionSubsystem - knowledge is progression.
//
// The one rule of AILG's design: the world unlocks only through learned
// lessons. This subsystem is the single authority for what the player has
// studied and passed, and it auto-saves after every change.
// See Docs/GDD.md for the design and Docs/ARCHITECTURE.md for the systems.

#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Progression/AILGSaveGame.h"
#include "ProgressionSubsystem.generated.h"

/** Insight award: flat bonus + the lesson's estimated minutes. */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnLessonStudied, FString, LessonId);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnLessonCompleted, FString, LessonId);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnInsightChanged, int32, InsightPoints);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnStreakChanged, int32, Streak);

UCLASS()
class AILG_API UProgressionSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	/** Fired when the player studies a knowledge fragment (first time only). */
	UPROPERTY(BlueprintAssignable)
	FAILGOnLessonStudied OnLessonStudied;

	/** Fired when the player passes a lesson's self-check gate (first time only). */
	UPROPERTY(BlueprintAssignable)
	FAILGOnLessonCompleted OnLessonCompleted;

	UPROPERTY(BlueprintAssignable)
	FAILGOnInsightChanged OnInsightChanged;

	/** Fired when the flawless streak changes (pass, break, or reset). */
	UPROPERTY(BlueprintAssignable)
	FAILGOnStreakChanged OnStreakChanged;

	// USubsystem interface
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;

	// ---- State queries ----

	/** True when the player has studied (interacted with) the lesson fragment. */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	bool IsStudied(const FString& LessonId) const;

	/** True when the player has passed the lesson's self-check gate. */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	bool IsCompleted(const FString& LessonId) const;

	/** True when every prereq of the lesson is completed (or it has none). */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	bool IsUnlocked(const FString& LessonId) const;

	/** Current insight total. */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	int32 GetInsightPoints() const { return InsightPoints; }

	/** Gates passed in a row with no wrong answer. */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	int32 GetCurrentStreak() const { return CurrentStreak; }

	/** Best streak ever reached. */
	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	int32 GetBestStreak() const { return BestStreak; }

	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	const TArray<FString>& GetStudiedLessons() const { return StudiedLessons; }

	UFUNCTION(BlueprintPure, Category = "AILG|Progression")
	const TArray<FString>& GetCompletedLessons() const { return CompletedLessons; }

	// ---- State changes ----

	/** Register that the player studied the lesson. Returns true when new. */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	bool MarkStudied(const FString& LessonId);

	/**
	 * Complete the lesson and award insight (50 + lesson minutes).
	 * Returns true when new. Does NOT check prereqs - the gates enforce that;
	 * completing out of order is allowed so level authors cannot soft-lock.
	 */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	bool CompleteLesson(const FString& LessonId);

	/**
	 * Record how a gate was cleared. A flawless run extends the streak and
	 * pays a bonus on the next CompleteLesson; a wrong answer resets it.
	 * Call this immediately BEFORE CompleteLesson for the same lesson.
	 */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	void NoteGateResult(bool bFlawless);

	/** Reset the streak without completing anything (injected instructions). */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	void BreakStreak();

	/** Wipe all progress and save. (Console: AILGReset) */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	void ResetProgress();

	/**
	 * Write the current state to disk now and report whether it worked.
	 *
	 * Every state change already autosaves; this exists so a basecamp shrine can
	 * give the player a deliberate "I am stopping here" moment, and so the caller
	 * can tell them whether the write actually landed instead of assuming it did.
	 */
	UFUNCTION(BlueprintCallable, Category = "AILG|Progression")
	bool SaveNow();

private:
	void LoadFromDisk();
	bool SaveToDisk();

	UPROPERTY()
	TArray<FString> StudiedLessons;

	UPROPERTY()
	TArray<FString> CompletedLessons;

	int32 InsightPoints = 0;

	/** Consecutive flawless gate passes. Persisted, because chasing it is fun. */
	UPROPERTY()
	int32 CurrentStreak = 0;

	UPROPERTY()
	int32 BestStreak = 0;

	static constexpr const TCHAR* SlotName = TEXT("AILGSlot");

	/** Bumped in lockstep with UAILGSaveGame::SchemaVersion. */
	static constexpr int32 SaveSchemaVersion = 2;
};
