// AAILGPlayerController - input, interaction and the on-screen heads-up.
//
// v0.1 philosophy: the game must be PLAYABLE the moment it compiles, with no
// editor assets at all. So:
//   - Input is bound to raw keys here (WASD, Space, E, J, 1/2/3) instead of
//     Enhanced Input assets. Upgrading to Input Actions/Mapping Contexts is
//     a documented next step (Docs/ARCHITECTURE.md).
//   - Feedback (prompts, lesson text, quiz questions) goes to on-screen
//     debug messages. Real UMG widgets replace those later without changing
//     any gameplay code.
//
// Console commands (press ` in PIE) for testing progression without playing:
//   AILGCompleteLesson L02   - force-complete a lesson
//   AILGReset                - wipe the save
//   AILGJournal              - dump the journal to screen and log
//   AILGAnswer 1             - answer the active gate question (same as key 1)

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "AILGPlayerController.generated.h"

class ASelfCheckGate;

UCLASS()
class AILG_API AAILGPlayerController : public APlayerController
{
	GENERATED_BODY()

public:
	AAILGPlayerController();

	virtual void Tick(float DeltaSeconds) override;

	// Called by the engine when the input component is ready.
	virtual void SetupInputComponent() override;

	/** How far away interaction works (cm). */
	UPROPERTY(EditDefaultsOnly, Category = "AILG|Interaction")
	float InteractionRadius = 350.0f;

	// ---- Console commands (type in the console while playing) ----

	/** Force-complete a lesson: "AILGCompleteLesson L02". */
	UFUNCTION(Exec)
	void AILGCompleteLesson(const FString& LessonId);

	/** Wipe all progress: "AILGReset". */
	UFUNCTION(Exec)
	void AILGReset();

	/** Show the lab notebook: "AILGJournal" (same as the J key). */
	UFUNCTION(Exec)
	void AILGJournal();

	/** Answer the active gate question (1-based): "AILGAnswer 1". */
	UFUNCTION(Exec)
	void AILGAnswer(int32 OptionNumber);

protected:
	virtual void BeginPlay() override;

private:
	// ---- Input handlers (raw-key v0.1 binding) ----
	void OnForwardPressed(); void OnForwardReleased();
	void OnBackPressed();  void OnBackReleased();
	void OnLeftPressed();  void OnLeftReleased();
	void OnRightPressed(); void OnRightReleased();
	void OnJumpPressed();  void OnJumpReleased();
	void OnInteractPressed();
	void OnJournalPressed();
	void OnAnswer1Pressed(); void OnAnswer2Pressed(); void OnAnswer3Pressed();
	void OnAnswerKey(int32 AnswerIndex);

	// ---- Helpers ----
	void UpdateNearestInteractable();
	void ShowMessage(int32 Key, const FString& Text, float Duration, const FColor& Color);
	void ShowJournal();

	// Held-key state for movement.
	bool bHoldingForward = false;
	bool bHoldingBack = false;
	bool bHoldingLeft = false;
	bool bHoldingRight = false;

	/** Gate currently in dialogue with (answering keys go to it). */
	TWeakObjectPtr<ASelfCheckGate> ActiveGate;

	/** Nearest interactable found during the last sweep (for prompts). */
	TWeakObjectPtr<AActor> FocusedActor;

	/** On-screen message keys, so each UI slot can overwrite itself. */
	static constexpr int32 MsgControls = 0;
	static constexpr int32 MsgPrompt = 1;
	static constexpr int32 MsgQuizQuestion = 2;
	static constexpr int32 MsgQuizOptions = 3;
	static constexpr int32 MsgLessonA = 4;
	static constexpr int32 MsgLessonB = 5;
	static constexpr int32 MsgLessonC = 6;
	static constexpr int32 MsgFlash = 7;
};
