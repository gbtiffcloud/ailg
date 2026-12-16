// UProgressionSubsystem implementation.

#include "Progression/ProgressionSubsystem.h"

#include "AILG.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Kismet/GameplayStatics.h"

void UProgressionSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	LoadFromDisk();
	UE_LOG(LogAILG, Log,
		TEXT("Progression loaded: %d studied, %d completed, %d insight."),
		StudiedLessons.Num(), CompletedLessons.Num(), InsightPoints);
}

void UProgressionSubsystem::LoadFromDisk()
{
	if (USaveGame* Loaded = UGameplayStatics::LoadGameFromSlot(SlotName, 0))
	{
		if (UAILGSaveGame* Save = Cast<UAILGSaveGame>(Loaded))
		{
			StudiedLessons = Save->StudiedLessons;
			CompletedLessons = Save->CompletedLessons;
			InsightPoints = Save->InsightPoints;
			CurrentStreak = Save->CurrentStreak;
			BestStreak = Save->BestStreak;

			// v1 saves predate streaks: their zeroed fields are already the
			// correct "no streak yet" answer, so nothing needs converting.
			if (Save->SchemaVersion < SaveSchemaVersion)
			{
				UE_LOG(LogAILG, Log,
					TEXT("Save is schema v%d (current v%d). Fields kept, streaks start at 0."),
					Save->SchemaVersion, SaveSchemaVersion);
			}
			return;
		}
	}
	// No save yet (first run) - defaults are fine.
}

bool UProgressionSubsystem::SaveToDisk()
{
	UAILGSaveGame* Save = Cast<UAILGSaveGame>(
		UGameplayStatics::CreateSaveGameObject(UAILGSaveGame::StaticClass()));
	if (!Save)
	{
		return false;
	}
	Save->SchemaVersion = SaveSchemaVersion;
	Save->StudiedLessons = StudiedLessons;
	Save->CompletedLessons = CompletedLessons;
	Save->InsightPoints = InsightPoints;
	Save->CurrentStreak = CurrentStreak;
	Save->BestStreak = BestStreak;
	// Returning the result matters: a basecamp shrine tells the player whether
	// their progress actually landed, instead of claiming success blindly.
	return UGameplayStatics::SaveGameToSlot(Save, SlotName, 0);
}

bool UProgressionSubsystem::SaveNow()
{
	const bool bSaved = SaveToDisk();
	UE_LOG(LogAILG, Log, TEXT("Save requested by shrine: %s"),
		bSaved ? TEXT("written") : TEXT("FAILED"));
	return bSaved;
}

bool UProgressionSubsystem::IsStudied(const FString& LessonId) const
{
	return StudiedLessons.Contains(LessonId);
}

bool UProgressionSubsystem::IsCompleted(const FString& LessonId) const
{
	return CompletedLessons.Contains(LessonId);
}

bool UProgressionSubsystem::IsUnlocked(const FString& LessonId) const
{
	const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr;
	if (!Curriculum)
	{
		return false;
	}

	FLessonData Lesson;
	if (!Curriculum->FindLesson(LessonId, Lesson))
	{
		return false;
	}
	for (const FString& Prereq : Lesson.Prereqs)
	{
		if (!IsCompleted(Prereq))
		{
			return false;
		}
	}
	return true;
}

bool UProgressionSubsystem::MarkStudied(const FString& LessonId)
{
	if (StudiedLessons.Contains(LessonId))
	{
		return false;
	}
	StudiedLessons.Add(LessonId);
	SaveToDisk();
	OnLessonStudied.Broadcast(LessonId);
	return true;
}

bool UProgressionSubsystem::CompleteLesson(const FString& LessonId)
{
	if (CompletedLessons.Contains(LessonId))
	{
		return false;
	}
	CompletedLessons.Add(LessonId);

	// Insight = 50 + the lesson's honest time estimate, so harder lessons
	// award more progression currency.
	int32 Award = 50;
	if (const UCurriculumSubsystem* Curriculum = GetGameInstance()
		? GetGameInstance()->GetSubsystem<UCurriculumSubsystem>()
		: nullptr)
	{
		FLessonData Lesson;
		if (Curriculum->FindLesson(LessonId, Lesson))
		{
			Award += Lesson.Minutes;
		}
	}
	// A flawless streak pays extra. This is the whole incentive design: careful
	// answering beats guessing, and guessing costs you the multiplier.
	const int32 StreakBonus = 10 * FMath::Min(CurrentStreak, 5);
	Award += StreakBonus;

	InsightPoints += Award;

	SaveToDisk();
	OnLessonCompleted.Broadcast(LessonId);
	OnInsightChanged.Broadcast(InsightPoints);

	UE_LOG(LogAILG, Log,
		TEXT("Lesson %s completed! +%d insight (%d base, %d streak, total %d)."),
		*LessonId, Award, Award - StreakBonus, StreakBonus, InsightPoints);
	return true;
}

void UProgressionSubsystem::ResetProgress()
{
	StudiedLessons.Reset();
	CompletedLessons.Reset();
	InsightPoints = 0;
	CurrentStreak = 0;
	BestStreak = 0;
	SaveToDisk();
	OnInsightChanged.Broadcast(InsightPoints);
	OnStreakChanged.Broadcast(CurrentStreak);
	UE_LOG(LogAILG, Log, TEXT("Progress reset."));
}

void UProgressionSubsystem::NoteGateResult(bool bFlawless)
{
	if (bFlawless)
	{
		++CurrentStreak;
		BestStreak = FMath::Max(BestStreak, CurrentStreak);
		UE_LOG(LogAILG, Log, TEXT("Flawless gate. Streak %d (best %d)."), CurrentStreak, BestStreak);
	}
	else
	{
		if (CurrentStreak > 0)
		{
			UE_LOG(LogAILG, Log, TEXT("Streak broken at %d - a wrong answer was taken."), CurrentStreak);
		}
		CurrentStreak = 0;
	}

	SaveToDisk();
	OnStreakChanged.Broadcast(CurrentStreak);
}

void UProgressionSubsystem::BreakStreak()
{
	if (CurrentStreak == 0)
	{
		return;
	}

	UE_LOG(LogAILG, Log, TEXT("Streak broken at %d - unverified instruction followed."), CurrentStreak);
	CurrentStreak = 0;
	SaveToDisk();
	OnStreakChanged.Broadcast(CurrentStreak);
}
