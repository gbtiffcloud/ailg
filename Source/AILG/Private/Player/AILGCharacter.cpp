// AAILGCharacter implementation.

#include "Player/AILGCharacter.h"

#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "UObject/ConstructorHelpers.h"

AAILGCharacter::AAILGCharacter()
{
	// Turn the avatar toward the movement direction (classic third-person feel)
	// while the camera keeps its own orientation from mouse input.
	bUseControllerRotationPitch = false;
	bUseControllerRotationYaw = false;
	bUseControllerRotationRoll = false;

	UCharacterMovementComponent* Movement = GetCharacterMovement();
	Movement->bOrientRotationToMovement = true;
	Movement->RotationRate = FRotator(0.0f, 540.0f, 0.0f);
	Movement->JumpZVelocity = 500.0f;
	Movement->AirControl = 0.30f;

	PrimaryActorTick.bCanEverTick = false;

	// ---- Temporary blocky avatar (no assets needed) ----
	BodyProxy = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("BodyProxy"));
	BodyProxy->SetupAttachment(GetCapsuleComponent());
	BodyProxy->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	BodyProxy->SetRelativeLocation(FVector(0.0f, 0.0f, -45.0f));
	BodyProxy->SetRelativeScale3D(FVector(0.65f, 0.65f, 1.55f));
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(
			TEXT("/Engine/BasicShapes/Cube.Cube"));
		if (CubeAsset.Succeeded())
		{
			BodyProxy->SetStaticMesh(CubeAsset.Object);
		}
	}

	// ---- Third-person camera ----
	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(GetCapsuleComponent());
	CameraBoom->TargetArmLength = 350.0f;
	CameraBoom->SetRelativeRotation(FRotator(-55.0f, 0.0f, 0.0f));
	CameraBoom->bUsePawnControlRotation = true; // follow the mouse-controlled view
	CameraBoom->bEnableCameraLag = true;
	CameraBoom->CameraLagSpeed = 12.0f;

	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->SetRelativeLocation(FVector(0.0f, 0.0f, 40.0f));
}

void AAILGCharacter::BeginPlay()
{
	Super::BeginPlay();
}
