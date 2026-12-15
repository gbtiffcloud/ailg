using UnrealBuildTool;
using System.Collections.Generic;

// AILG (AI Learning Game)
// Game (shipping/cook-on-the-fly) target. Build this to run the standalone game.

public class AILGTarget : TargetRules
{
	public AILGTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;

		// Keep in sync with AILGEditorTarget.cs.
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;

		ExtraModuleNames.AddRange(new string[] { "AILG" });
	}
}
