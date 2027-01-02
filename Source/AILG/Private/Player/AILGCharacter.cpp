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
	Movement->JumpZVelocity = 620.0f;
	Movement->AirControl = 0.35f;
	// Tomb Raider's Lara moves briskly and decisively; a slow walk makes a big
	// stone room feel like a corridor. 420 is roughly a jog.
	Movement->MaxWalkSpeed = 420.0f;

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
	//
	// Framed like a modern Tomb Raider rather than a generic third person: the
	// arm sits close and high over the shoulder, pitched slightly down, so the
	// character occupies the lower-left third of the screen and the room is
	// visible ahead. A long, centred, low arm (the earlier 350 / -55 setup) made
	// every shot look down at the floor and hid the architecture.
	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(GetCapsuleComponent());
	CameraBoom->TargetArmLength = 260.0f;
	CameraBoom->SetRelativeRotation(FRotator(-12.0f, 0.0f, 0.0f));
	// Over-the-right-shoulder offset: the character sits off-centre, which is
	// what gives the view its "cinematic" framing.
	CameraBoom->SocketOffset = FVector(0.0f, 55.0f, 95.0f);
	CameraBoom->bUsePawnControlRotation = true; // follow the mouse-controlled view
	CameraBoom->bEnableCameraLag = true;
	CameraBoom->CameraLagSpeed = 10.0f;
	CameraBoom->bEnableCameraRotationLag = true;
	CameraBoom->CameraRotationLagSpeed = 14.0f;
	// Slight pull-back when running fast, so motion reads as speed.
	// (CameraLagMaxDistance clamps the lag; there is no separate bool for it.)
	CameraBoom->CameraLagMaxDistance = 40.0f;

	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->SetRelativeLocation(FVector(0.0f, 0.0f, 30.0f));
	FollowCamera->SetFieldOfView(92.0f); // a touch wide, like the reboot's caverns
}

void AAILGCharacter::BeginPlay()
{
	Super::BeginPlay();
}
