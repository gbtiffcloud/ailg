// AILGGameModeBase implementation.

#include "AILGGameModeBase.h"

#include "AILG.h"
#include "Curriculum/CurriculumSubsystem.h"
#include "Player/AILGCharacter.h"
#include "Player/AILGPlayerController.h"

AILGGameModeBase::AILGGameModeBase()
{
	// Pure-C++ defaults: the game plays with zero editor assets.
	DefaultPawnClass = AAILGCharacter::StaticClass();
	PlayerControllerClass = AAILGPlayerController::StaticClass();
}

void AILGGameModeBase::BeginPlay()
{
	Super::BeginPlay();

	// Log the state of the world's content at startup so problems are visible
	// immediately in the Output Log (filter: "AILG").
	if (const UGameInstance* GI = GetGameInstance())
	{
		if (const UCurriculumSubsystem* Curriculum = GI->GetSubsystem<UCurriculumSubsystem>())
		{
			int32 Lessons = 0;
			for (const FModuleData& Module : Curriculum->GetModules())
			{
				Lessons += Module.Lessons.Num();
			}
			UE_LOG(LogAILG, Log,
				TEXT("AILG started. Curriculum: %s (%d modules, %d lessons)."),
				Curriculum->IsLoaded() ? TEXT("loaded") : TEXT("NOT LOADED - check Data/Curriculum.json"),
				Curriculum->GetModules().Num(), Lessons);
		}
	}
}
