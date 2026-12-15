// UCurriculumSubsystem implementation - JSON loading and lookups.

#include "Curriculum/CurriculumSubsystem.h"

#include "AILG.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonSerializer.h"
#include "JsonObjectConverter.h"

void UCurriculumSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	LoadCurriculum();
}

bool UCurriculumSubsystem::ReloadCurriculum()
{
	Modules.Reset();
	return LoadCurriculum();
}

bool UCurriculumSubsystem::LoadCurriculum()
{
	// ProjectDir() points at the repository root in the editor, and at the
	// staged project folder in packaged builds (thanks to
	// +DirectoriesToAlwaysStageAsUFS=(Path="Data") in DefaultEngine.ini).
	const FString JsonPath = FPaths::ProjectDir() / TEXT("Data/Curriculum.json");

	FString JsonText;
	if (!FFileHelper::LoadFileToString(JsonText, *JsonPath))
	{
		UE_LOG(LogAILG, Error,
			TEXT("Could not read curriculum file '%s'. The game will run but every lesson lookup fails. ")
			TEXT("Check the file exists and is not excluded by .gitignore."), *JsonPath);
		return false;
	}

	TSharedPtr<FJsonObject> RootObject;
	const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(JsonText);
	if (!FJsonSerializer::Deserialize(Reader, RootObject) || !RootObject.IsValid())
	{
		UE_LOG(LogAILG, Error, TEXT("Curriculum.json is not valid JSON. Nothing loaded."));
		return false;
	}

	const TArray<TSharedPtr<FJsonValue>>* ModuleArray = nullptr;
	if (!RootObject->TryGetArrayField(TEXT("modules"), ModuleArray) || ModuleArray == nullptr)
	{
		UE_LOG(LogAILG, Error, TEXT("Curriculum.json has no 'modules' array. Nothing loaded."));
		return false;
	}

	for (const TSharedPtr<FJsonValue>& ModuleValue : *ModuleArray)
	{
		const TSharedPtr<FJsonObject> ModuleObject = ModuleValue->AsObject();
		if (!ModuleObject.IsValid())
		{
			continue;
		}

		FModuleData Module;
		if (FJsonObjectConverter::JsonObjectToUStruct<FModuleData>(
				ModuleObject.ToSharedRef(), &Module, 0, 0))
		{
			Modules.Add(MoveTemp(Module));
		}
		else
		{
			UE_LOG(LogAILG, Warning,
				TEXT("Failed to parse a module object in Curriculum.json - skipped."));
		}
	}

	const int32 LessonCount = [this]()
	{
		int32 Count = 0;
		for (const FModuleData& M : Modules) { Count += M.Lessons.Num(); }
		return Count;
	}();

	if (LessonCount == 0)
	{
		UE_LOG(LogAILG, Error,
			TEXT("Curriculum.json parsed but contains no lessons. Check the schema against CurriculumTypes.h."));
		return false;
	}

	UE_LOG(LogAILG, Log,
		TEXT("Curriculum loaded: %d modules, %d lessons."), Modules.Num(), LessonCount);

	ValidateCurriculum();
	OnCurriculumLoaded.Broadcast();
	return true;
}

void UCurriculumSubsystem::ValidateCurriculum() const
{
	// Collect every known lesson id.
	TSet<FString> KnownIds;
	for (const FModuleData& Module : Modules)
	{
		for (const FLessonData& Lesson : Module.Lessons)
		{
			KnownIds.Add(Lesson.Id);
		}
	}

	// Prereqs must reference lessons that exist.
	for (const FModuleData& Module : Modules)
	{
		for (const FLessonData& Lesson : Module.Lessons)
		{
			for (const FString& Prereq : Lesson.Prereqs)
			{
				if (!KnownIds.Contains(Prereq))
				{
					UE_LOG(LogAILG, Warning,
						TEXT("Lesson %s has prereq '%s' which does not exist in the curriculum."),
						*Lesson.Id, *Prereq);
				}
			}
			if (Lesson.SelfChecks.Num() == 0)
			{
				UE_LOG(LogAILG, Warning,
					TEXT("Lesson %s has no self-check questions; its gate cannot be passed."),
					*Lesson.Id);
			}
		}
	}
}

bool UCurriculumSubsystem::FindModule(const FString& ModuleId, FModuleData& OutModule) const
{
	for (const FModuleData& Module : Modules)
	{
		if (Module.Id == ModuleId)
		{
			OutModule = Module;
			return true;
		}
	}
	return false;
}

bool UCurriculumSubsystem::FindLesson(const FString& LessonId, FLessonData& OutLesson) const
{
	for (const FModuleData& Module : Modules)
	{
		for (const FLessonData& Lesson : Module.Lessons)
		{
			if (Lesson.Id == LessonId)
			{
				OutLesson = Lesson;
				return true;
			}
		}
	}
	return false;
}

bool UCurriculumSubsystem::FindModuleForLesson(const FString& LessonId, FModuleData& OutModule) const
{
	for (const FModuleData& Module : Modules)
	{
		for (const FLessonData& Lesson : Module.Lessons)
		{
			if (Lesson.Id == LessonId)
			{
				OutModule = Module;
				return true;
			}
		}
	}
	return false;
}
