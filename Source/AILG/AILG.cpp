// AILG (AI Learning Game) - module implementation.

#include "AILG.h"
#include "Modules/ModuleManager.h"

DEFINE_LOG_CATEGORY(LogAILG);

// Minimal module class. Startup/Shutdown are good places for module-level
// bookkeeping later; the game itself starts in AILGGameModeBase.
class FAILGModule : public IModuleInterface
{
public:
	virtual void StartupModule() override
	{
		UE_LOG(LogAILG, Log, TEXT("AILG module starting. Curriculum lives in Data/Curriculum.json"));
	}

	virtual void ShutdownModule() override
	{
		UE_LOG(LogAILG, Log, TEXT("AILG module shutting down."));
	}
};

// Declares "AILG" as the primary game module (the one listed in AILG.uproject).
IMPLEMENT_PRIMARY_GAME_MODULE(FAILGModule, AILG, "AILG");
