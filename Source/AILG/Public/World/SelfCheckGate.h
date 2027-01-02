// ASelfCheckGate - a sealed wall that opens only when the player proves the
// lesson's mental model through its "Check yourself" questions.
//
// Flow: fragment study (prereq) -> gate quiz -> passed -> wall opens + insight.
// Level authoring: place the actor as a wall/blocker, set LessonId, scale the
// wall to your corridor. The gate checks its own prerequisites at runtime and
// tells the player what is missing.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Curriculum/CurriculumTypes.h"
#include "Interaction/Interactable.h"
#include "SelfCheckGate.generated.h"

class UStaticMeshComponent;
class UPointLightComponent;

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnGatePassed, FString, LessonId);

UCLASS()
class AILG_API ASelfCheckGate : public AActor, public IInteractable
{
	GENERATED_BODY()

public:
	ASelfCheckGate();

	// The lesson this gate guards, e.g. "L01".
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "AILG|Curriculum")
	FString LessonId;

	/** Fired once when the gate is passed. Bind zone-unlock logic / UI here. */
	UPROPERTY(BlueprintAssignable)
	FAILGOnGatePassed OnGatePassed;

	/** True while the player is mid-quiz on this gate. */
	UFUNCTION(BlueprintPure, Category = "AILG|Gate")
	bool IsQuizActive() const { return bQuizActive; }

	/** True once passed (persists with the save). */
	UFUNCTION(BlueprintPure, Category = "AILG|Gate")
	bool IsPassed() const;

	/**
	 * Remove one wrong option from the current question.
	 * The player controller charges attention for this before calling it, so
	 * the gate stays dumb about cost and simply obeys.
	 */
	UFUNCTION(BlueprintCallable, Category = "AILG|Gate")
	void RevealHint();

	/** True when the current question already had a wrong option removed. */
	UFUNCTION(BlueprintPure, Category = "AILG|Gate")
	bool HasHint() const { return HintedWrongIndex != INDEX_NONE; }

	/**
	 * Submit an answer (0-based option index) to the current question.
	 * Called by the 1/2/3 keys, the AILGAnswer console command, or BP UI.
	 */
	UFUNCTION(BlueprintCallable, Category = "AILG|Gate")
	void SubmitAnswer(int32 AnswerIndex);

	// IInteractable
	virtual FString GetInteractionPrompt_Implementation() const override;
	virtual void Interact_Implementation(APlayerController* Controller) override;

protected:
	virtual void BeginPlay() override;

private:
	void StartQuiz();
	void ShowCurrentQuestion();
	void ClearQuizText();
	void PassGate();

	UPROPERTY(VisibleAnywhere)
	UStaticMeshComponent* Wall;

	UPROPERTY(VisibleAnywhere)
	UPointLightComponent* GateLight;

	bool bQuizActive = false;
	int32 CurrentQuestionIndex = 0;

	/** Cleared by any wrong answer. Decides whether the streak survives. */
	bool bFlawless = true;

	/** Option index removed by a hint, or INDEX_NONE. Per question. */
	int32 HintedWrongIndex = INDEX_NONE;

	/**
	 * The order options are actually shown in. A hint removes an entry, so key
	 * "2" is not necessarily curriculum option 2. SubmitAnswer translates.
	 */
	TArray<int32> DisplayedOptionIndices;

	/** Focus spent to start a self-check. */
	static constexpr float QuizAttentionCost = 15.0f;

	// On-screen message keys.
	static constexpr int32 GateMsgTitle = 300;
	static constexpr int32 GateMsgQuestion = 301;
	static constexpr int32 GateMsgOptA = 302;
	static constexpr int32 GateMsgOptB = 303;
	static constexpr int32 GateMsgOptC = 304;
	static constexpr int32 GateMsgFeedback = 305;
	static constexpr int32 GateMsgFlash = 306;
};
