using UnrealBuildTool;
using System.Collections.Generic;

// AILG (AI Learning Game)
// Editor target. This is the one you normally build in Visual Studio:
// "Development Editor" configuration -> opens the Unreal Editor with the game.

public class AILGEditorTarget : TargetRules
{
	public AILGEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;

		// Keep in sync with AILGTarget.cs.
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;

		ExtraModuleNames.AddRange(new string[] { "AILG" });
	}
}
