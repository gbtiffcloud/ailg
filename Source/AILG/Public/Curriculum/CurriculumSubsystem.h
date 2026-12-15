// UCurriculumSubsystem - loads and serves the AILG curriculum.
//
// The curriculum is DATA, not code: Data/Curriculum.json is compiled from the
// AI Mastery Knowledge Base (Dec 2026 edition) in Google Drive. This subsystem
// reads it once at startup and answers lookups for the rest of the game
// (fragments, gates, UI, progression). See Docs/CONTENT-PIPELINE.md.

#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Curriculum/CurriculumTypes.h"
#include "CurriculumSubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FAILGOnCurriculumLoaded);

/**
 * Owns the parsed curriculum. A GameInstanceSubsystem (one per game instance,
 * survives level changes) so every level can look up lesson data.
 */
UCLASS()
class AILG_API UCurriculumSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	/** Fired once after a successful load. UI can use this to build menus. */
	UPROPERTY(BlueprintAssignable)
	FAILGOnCurriculumLoaded OnCurriculumLoaded;

	// USubsystem interface
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;

	/** True when Curriculum.json was found, parsed and modules exist. */
	UFUNCTION(BlueprintPure, Category = "AILG|Curriculum")
	bool IsLoaded() const { return Modules.Num() > 0; }

	/** All modules in order "00".."10". */
	UFUNCTION(BlueprintPure, Category = "AILG|Curriculum")
	const TArray<FModuleData>& GetModules() const { return Modules; }

	/** Find a module by id ("02"). Returns false when unknown. */
	UFUNCTION(BlueprintPure, Category = "AILG|Curriculum")
	bool FindModule(const FString& ModuleId, FModuleData& OutModule) const;

	/** Find a lesson by id ("L05"). Returns false when unknown. */
	UFUNCTION(BlueprintPure, Category = "AILG|Curriculum")
	bool FindLesson(const FString& LessonId, FLessonData& OutLesson) const;

	/** Find the module that contains a given lesson. */
	UFUNCTION(BlueprintPure, Category = "AILG|Curriculum")
	bool FindModuleForLesson(const FString& LessonId, FModuleData& OutModule) const;

	/** Force a reload (useful after editing the JSON while in PIE). */
	UFUNCTION(BlueprintCallable, Category = "AILG|Curriculum")
	bool ReloadCurriculum();

private:
	/** Parse Data/Curriculum.json into Modules. */
	bool LoadCurriculum();

	/** Log sanity warnings: unknown prereqs, lessons without questions. */
	void ValidateCurriculum() const;

	UPROPERTY()
	TArray<FModuleData> Modules;
};
