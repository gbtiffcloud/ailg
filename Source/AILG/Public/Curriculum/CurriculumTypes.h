// AILG curriculum data types.
//
// These USTRUCTs mirror the schema of Data/Curriculum.json one-to-one, so the
// JSON file can be parsed straight into them with FJsonObjectConverter.
// Golden rule: every field added here must exist in the JSON (same name,
// case-insensitive) or it silently stays default-initialized.

#pragma once

#include "CoreMinimal.h"
#include "CurriculumTypes.generated.h"

/** One multiple-choice self-check question, asked at a lesson's gate. */
USTRUCT(BlueprintType)
struct FSelfCheckQuestion
{
	GENERATED_BODY()

	/** The question text, shown at the gate. */
	UPROPERTY(BlueprintReadOnly)
	FString Question;

	/** The answer options shown to the player. */
	UPROPERTY(BlueprintReadOnly)
	TArray<FString> Options;

	/** Index into Options of the correct answer (0-based). */
	UPROPERTY(BlueprintReadOnly)
	int32 CorrectIndex = 0;

	/** Shown after answering - explains WHY, right or wrong. */
	UPROPERTY(BlueprintReadOnly)
	FString Explanation;
};

/** One lesson (chapter) of the curriculum, e.g. "L02". */
USTRUCT(BlueprintType)
struct FLessonData
{
	GENERATED_BODY()

	/** Stable curriculum id, e.g. "O2" or "L14". Never reused. */
	UPROPERTY(BlueprintReadOnly)
	FString Id;

	/** Human title, e.g. "The attention budget and context rot". */
	UPROPERTY(BlueprintReadOnly)
	FString Title;

	/** "none" | "beginner" | "intermediate" | "advanced" - from the KB manifest. */
	UPROPERTY(BlueprintReadOnly)
	FString Difficulty;

	/** Honest active-learning time estimate from the KB manifest. */
	UPROPERTY(BlueprintReadOnly)
	int32 Minutes = 0;

	/** Lesson ids that must be COMPLETED before this lesson's gate opens. */
	UPROPERTY(BlueprintReadOnly)
	TArray<FString> Prereqs;

	/** The one idea the lesson exists to plant. Shown when studying a fragment. */
	UPROPERTY(BlueprintReadOnly)
	FString MentalModel;

	/** Three to five concrete moves the player should remember. */
	UPROPERTY(BlueprintReadOnly)
	TArray<FString> KeyIdeas;

	/** How this lesson fails in the real world - the gate questions lean on this. */
	UPROPERTY(BlueprintReadOnly)
	FString FailsWhen;

	/** The gameplay concept that embodies this lesson in its zone. */
	UPROPERTY(BlueprintReadOnly)
	FString Gameplay;

	/** Self-check questions asked at the lesson gate. */
	UPROPERTY(BlueprintReadOnly)
	TArray<FSelfCheckQuestion> SelfChecks;
};

/** One module of the curriculum (a zone in the game world). */
USTRUCT(BlueprintType)
struct FModuleData
{
	GENERATED_BODY()

	/** Stable module id "00".."10". */
	UPROPERTY(BlueprintReadOnly)
	FString Id;

	/** Module title, e.g. "Context engineering". */
	UPROPERTY(BlueprintReadOnly)
	FString Title;

	/** The layman question this module answers. */
	UPROPERTY(BlueprintReadOnly)
	FString Question;

	/** The in-game zone name, e.g. "The Context Garden". */
	UPROPERTY(BlueprintReadOnly)
	FString ZoneName;

	/** One-line theme of the zone in the game world. */
	UPROPERTY(BlueprintReadOnly)
	FString ZoneTheme;

	/** The lessons (chapters) of this module, in order. */
	UPROPERTY(BlueprintReadOnly)
	TArray<FLessonData> Lessons;
};
