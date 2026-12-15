// AAILGCharacter - the player's avatar.
//
// v0.1 uses a simple blocky proxy body so the project compiles and plays with
// ZERO editor assets. Later: create a skeletal mesh Blueprint child of this
// class and assign a real character mesh + animations (see Docs/ARCHITECTURE.md
// "Upgrading the avatar").

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "AILGCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UStaticMeshComponent;

UCLASS()
class AILG_API AAILGCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	AAILGCharacter();

	/** Third-person camera arm. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "AILG|Camera")
	USpringArmComponent* CameraBoom;

	/** Third-person camera. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "AILG|Camera")
	UCameraComponent* FollowCamera;

	/** Temporary blocky body so the player is visible before any art exists. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "AILG|Avatar")
	UStaticMeshComponent* BodyProxy;

protected:
	virtual void BeginPlay() override;
};
