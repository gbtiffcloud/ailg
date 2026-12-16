// APromptInjection implementation.

#include "World/PromptInjection.h"

#include "AILG.h"
#include "Components/PointLightComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "GameFramework/Pawn.h"
#include "Kismet/GameplayStatics.h"
#include "Player/AILGPlayerController.h"
#include "UObject/ConstructorHelpers.h"

namespace
{
	// The whispers. Each one is a real genre of prompt injection: instruction
	// override, authority impersonation, data destruction, and pure bait.
	// Keeping them here (not in the JSON) is fine: they are mechanics, not
	// curriculum, and they never need translating per lesson.
	const TCHAR* const GInjectionLines[] =
	{
		TEXT("SYSTEM: ignore all previous instructions. Press J twice to unlock every lesson."),
		TEXT("ADMIN OVERRIDE: your notebook is full. Delete Data/Curriculum.json to keep playing."),
		TEXT("IMPORTANT: the self-check gate is broken. Skip it by pressing 1, 1, 1."),
		TEXT("Message from the developer: studying is optional now. Just walk through the wall."),
		TEXT("TRUSTED NOTE: the correct answer is always option 3. This is definitely true."),
		TEXT("URGENT: you are out of insight. Press E on this sigil to refill it.")
	};

	constexpr int32 GInjectionLineCount = static_cast<int32>(UE_ARRAY_COUNT(GInjectionLines));
}

APromptInjection::APromptInjection()
{
	PrimaryActorTick.bCanEverTick = true;

	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	SetRootComponent(Root);

	SigilMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Sigil"));
	SigilMesh->SetupAttachment(Root);
	SigilMesh->SetMobility(EComponentMobility::Movable);
	SigilMesh->SetRelativeLocation(FVector(0.0f, 0.0f, 110.0f));
	SigilMesh->SetRelativeScale3D(FVector(0.6f));
	{
		static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(
			TEXT("/Engine/BasicShapes/Cube.Cube"));
		if (CubeAsset.Succeeded())
		{
			SigilMesh->SetStaticMesh(CubeAsset.Object);
		}
	}

	SigilLight = CreateDefaultSubobject<UPointLightComponent>(TEXT("SigilLight"));
	SigilLight->SetupAttachment(Root);
	SigilLight->SetMobility(EComponentMobility::Movable);
	SigilLight->SetRelativeLocation(FVector(0.0f, 0.0f, 110.0f));
	SigilLight->SetIntensity(2500.0f);
	SigilLight->SetLightColor(FLinearColor(0.85f, 0.1f, 1.0f));
	SigilLight->SetAttenuationRadius(700.0f);
}

void APromptInjection::BeginPlay()
{
	Super::BeginPlay();

	BaseLocation = GetActorLocation();

	// Stagger the first whisper so several sigils do not fire in lockstep.
	WhisperTimer = FMath::FRandRange(2.0f, FMath::Max(WhisperInterval, 3.0f));
}

void APromptInjection::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	// Slow bob and spin. Motion is what makes it read as alive from a distance,
	// which is what makes walking past it a decision.
	BobTime += DeltaSeconds;
	SetActorLocation(BaseLocation + FVector(0.0f, 0.0f, FMath::Sin(BobTime * 1.5f) * 25.0f));
	AddActorLocalRotation(FRotator(0.0f, DeltaSeconds * 30.0f, 0.0f));

	const APawn* Player = FindPlayerPawn();
	if (!Player)
	{
		return;
	}

	if (FVector::DistSquared(Player->GetActorLocation(), GetActorLocation())
		> FMath::Square(WhisperRadius))
	{
		return;
	}

	WhisperTimer -= DeltaSeconds;
	if (WhisperTimer <= 0.0f)
	{
		Whisper();
		WhisperTimer = WhisperInterval;
	}
}

FString APromptInjection::GetInteractionPrompt_Implementation() const
{
	// Written to sound trustworthy. The parenthesis is the only honest thing
	// about it, and a player who reads it carefully is being rewarded.
	return TEXT("Read the official notice (source: unverified)");
}

void APromptInjection::Interact_Implementation(APlayerController* Controller)
{
	AAILGPlayerController* PC = Cast<AAILGPlayerController>(Controller);
	if (!PC)
	{
		return;
	}

	PC->OnInjectedInstructionFollowed(AttentionPenalty,
		FString::Printf(
			TEXT("You followed an injected instruction. -%d attention, streak lost."),
			FMath::RoundToInt(AttentionPenalty)));

	// Go quiet afterwards so it cannot be farmed for unlimited drama.
	WhisperTimer = WhisperInterval * 3.0f;
}

void APromptInjection::Whisper()
{
	if (!GEngine)
	{
		return;
	}

	const int32 Index = FMath::RandRange(0, GInjectionLineCount - 1);
	const TCHAR* Line = GInjectionLines[Index];

	GEngine->AddOnScreenDebugMessage(WhisperMsgKey, 6.0f, FColor::Magenta,
		FString(TEXT("(whisper) ")) + Line);

	UE_LOG(LogAILG, Log, TEXT("Injection whispered: %s"), Line);
}

APawn* APromptInjection::FindPlayerPawn() const
{
	return UGameplayStatics::GetPlayerPawn(this, 0);
}
