// AKnowledgeFragment - a collectible orb that carries one curriculum lesson.
//
// The player walks up, presses E, and the lesson's mental model and key ideas
// appear. The lesson is then marked "studied" in the progression save, which
// is the prerequisite for opening the lesson's SelfCheckGate.
//
// Level authoring: drop this actor in the world and set LessonId (e.g. "L02").
// Everything else (title, text, questions) comes from Data/Curriculum.json.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Curriculum/CurriculumTypes.h"
#include "Interaction/Interactable.h"
#include "KnowledgeFragment.generated.h"

class UStaticMeshComponent;
class UPointLightComponent;

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FAILGOnFragmentStudied, FLessonData, Lesson);

UCLASS()
class AILG_API AKnowledgeFragment : public AActor, public IInteractable
{
	GENERATED_BODY()

public:
	AKnowledgeFragment();

	virtual void Tick(float DeltaSeconds) override;

	// The lesson this fragment teaches, e.g. "O2" or "L14".
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "AILG|Curriculum")
	FString LessonId;

	/** Fired when this fragment is studied (first time only). Bind UI here. */
	UPROPERTY(BlueprintAssignable)
	FAILGOnFragmentStudied OnFragmentStudied;

	// IInteractable
	virtual FString GetInteractionPrompt_Implementation() const override;
	virtual void Interact_Implementation(APlayerController* Controller) override;

protected:
	virtual void BeginPlay() override;

private:
	void ShowLessonText(const FLessonData& Lesson, bool bAlreadyStudied);

	UPROPERTY(VisibleAnywhere)
	UStaticMeshComponent* OrbMesh;

	UPROPERTY(VisibleAnywhere)
	UPointLightComponent* OrbLight;

	/** Focus spent to study a fragment the first time. Re-reading is free. */
	static constexpr float StudyAttentionCost = 18.0f;

	// On-screen message keys (see AAILGPlayerController for the shared ones).
	static constexpr int32 FragmentMsgA = 200;
	static constexpr int32 FragmentMsgB = 201;
	static constexpr int32 FragmentMsgC = 202;
	static constexpr int32 FragmentMsgD = 203;
	static constexpr int32 FragmentMsgE = 204;
	static constexpr int32 FragmentMsgF = 205;
};
