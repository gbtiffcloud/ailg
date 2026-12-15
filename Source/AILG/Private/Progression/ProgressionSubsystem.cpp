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
			return;
		}
	}
	// No save yet (first run) - defaults are fine.
}

void UProgressionSubsystem::SaveToDisk()
{
	UAILGSaveGame* Save = Cast<UAILGSaveGame>(
		UGameplayStatics::CreateSaveGameObject(UAILGSaveGame::StaticClass()));
	if (!Save)
	{
		return;
	}
	Save->StudiedLessons = StudiedLessons;
	Save->CompletedLessons = CompletedLessons;
	Save->InsightPoints = InsightPoints;
	UGameplayStatics::SaveGameToSlot(Save, SlotName, 0);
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
	InsightPoints += Award;

	SaveToDisk();
	OnLessonCompleted.Broadcast(LessonId);
	OnInsightChanged.Broadcast(InsightPoints);

	UE_LOG(LogAILG, Log,
		TEXT("Lesson %s completed! +%d insight (total %d)."),
		*LessonId, Award, InsightPoints);
	return true;
}

void UProgressionSubsystem::ResetProgress()
{
	StudiedLessons.Reset();
	CompletedLessons.Reset();
	InsightPoints = 0;
	SaveToDisk();
	OnInsightChanged.Broadcast(InsightPoints);
	UE_LOG(LogAILG, Log, TEXT("Progress reset."));
}
