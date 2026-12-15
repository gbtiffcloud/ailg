using UnrealBuildTool;

// AILG (AI Learning Game) primary gameplay module.
//
// Module dependencies, and why each is here:
//   Core, CoreUObject, Engine - the minimum for any gameplay module.
//   InputCore                  - key/input types used by the player controller.
//   Json, JsonUtilities        - loading Data/Curriculum.json into USTRUCTs
//                                (FJsonObjectConverter lives in JsonUtilities).
//
// When to add more:
//   EnhancedInput - when upgrading input to Input Actions / Mapping Contexts.
//   UMG, Slate     - when building the Journal and Self-Check UI widgets.

public class AILG : ModuleRules
{
	public AILG(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		PublicDependencyModuleNames.AddRange(new string[]
		{
			"Core",
			"CoreUObject",
			"Engine",
			"InputCore",
			"Json",
			"JsonUtilities"
		});
	}
}
