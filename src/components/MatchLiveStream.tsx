import { useEffect, useRef, useState } from "react";
import {
    LiveKitRoom,
    RoomAudioRenderer,
    StartAudio,
    VideoTrack,
    isTrackReference,
    useConnectionState,
    useLocalParticipant,
    useTracks,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { ConnectionState, Track, VideoPresets } from "livekit-client";

interface MatchLiveStreamProps {
    wsUrl: string;
    token: string;
    mode: "broadcast" | "view";
    onLeave: () => void;
}

function StreamVideoStage({
    mode,
    roomError,
}: {
    mode: "broadcast" | "view";
    roomError: string | null;
}) {
    const isBroadcaster = mode === "broadcast";
    const connectionState = useConnectionState();
    const { localParticipant } = useLocalParticipant();
    const tracks = useTracks(
        [{ source: Track.Source.Camera, withPlaceholder: false }],
        { onlySubscribed: !isBroadcaster }
    );

    const [mediaError, setMediaError] = useState<string | null>(null);
    const [micWarning, setMicWarning] = useState<string | null>(null);
    const [retryTick, setRetryTick] = useState(0);

    useEffect(() => {
        if (!isBroadcaster || connectionState !== ConnectionState.Connected) return;

        let cancelled = false;
        setMediaError(null);
        setMicWarning(null);

        const startMedia = async () => {
            if (
                localParticipant.permissions &&
                !localParticipant.permissions.canPublish
            ) {
                if (!cancelled) {
                    setMediaError(
                        "Stream token has canPublish=false. Fix /stream-token on the backend for Watchers."
                    );
                }
                return;
            }

            if (!navigator.mediaDevices?.getUserMedia) {
                if (!cancelled) {
                    setMediaError(
                        "Camera blocked by browser. Open on http://localhost or HTTPS."
                    );
                }
                return;
            }

            try {
                await localParticipant.setCameraEnabled(true);
            } catch (err) {
                console.error("[MatchLiveStream] Camera error:", err);
                if (!cancelled) {
                    const msg =
                        err instanceof Error
                            ? `${err.name}: ${err.message}`
                            : "Could not access camera.";
                    setMediaError(msg);
                }
                return;
            }

            // Mic runs separately so a missing/denied mic never blocks video
            try {
                await localParticipant.setMicrophoneEnabled(true);
            } catch (err) {
                console.warn("[MatchLiveStream] Mic warning:", err);
                if (!cancelled) {
                    const msg =
                        err instanceof Error ? err.message : "Microphone unavailable";
                    setMicWarning(`No mic (${msg})`);
                }
            }
        };

        void startMedia();

        return () => {
            cancelled = true;
        };
    }, [isBroadcaster, connectionState, localParticipant, retryTick]);

    const cameraTrack = tracks
        .filter(isTrackReference)
        .find((t) =>
            isBroadcaster ? t.participant.isLocal : !t.participant.isLocal
        );

    const visibleError = roomError || mediaError;

    if (visibleError) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#12132A] text-white p-4 text-center">
                <div className="font-display text-sm font-bold uppercase text-[#FF3366]">
                    STREAM ERROR
                </div>
                <div className="font-sans text-xs text-white/85 max-w-md break-words">
                    {visibleError}
                </div>
                {isBroadcaster && !roomError && (
                    <button
                        type="button"
                        onClick={() => setRetryTick((n) => n + 1)}
                        className="mt-1 bg-[#FFE600] text-black border-2 border-black px-3 py-1 font-display text-xs font-bold uppercase cursor-pointer"
                    >
                        RETRY CAMERA
                    </button>
                )}
            </div>
        );
    }

    if (!cameraTrack) {
        let statusText = "Waiting for Watcher camera…";
        if (connectionState === ConnectionState.Connecting) {
            statusText = "Connecting to LiveKit server…";
        } else if (connectionState === ConnectionState.Reconnecting) {
            statusText = "Reconnecting to LiveKit…";
        } else if (connectionState === ConnectionState.Disconnected) {
            statusText = "Disconnected from LiveKit server.";
        } else if (isBroadcaster) {
            statusText = "Starting camera… (allow permission if prompted)";
        }

        return (
            <div className="w-full h-full flex items-center justify-center bg-[#12132A] text-white font-display text-sm uppercase p-4 text-center">
                {statusText}
            </div>
        );
    }

    return (
        <>
            <VideoTrack
                trackRef={cameraTrack}
                className="w-full h-full object-cover"
            />
            {micWarning && (
                <div className="absolute bottom-3 left-3 bg-[#FFE600] text-black border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase">
                    {micWarning}
                </div>
            )}
        </>
    );
}

export function MatchLiveStream({
    wsUrl,
    token,
    mode,
    onLeave,
}: MatchLiveStreamProps) {
    const isBroadcaster = mode === "broadcast";
    const hasLeftRef = useRef(false);
    const roomErrorRef = useRef<string | null>(null);
    const [roomError, setRoomError] = useState<string | null>(null);

    const reportError = (msg: string) => {
        roomErrorRef.current = msg;
        setRoomError(msg);
        console.error("[MatchLiveStream]", msg);
    };

    const handleLeave = () => {
        if (hasLeftRef.current) return;
        hasLeftRef.current = true;
        onLeave();
    };

    return (
        <div className="relative w-full aspect-video bg-black border-[3px] border-black shadow-[4px_4px_0px_#000] overflow-hidden">
            <LiveKitRoom
                serverUrl={wsUrl}
                token={token}
                connect={true}
                video={false}
                audio={false}
                onError={(err) => reportError(err.message || "LiveKit connection error")}
                onMediaDeviceFailure={(failure) =>
                    reportError(`Camera/mic failed: ${failure ?? "device unavailable"}`)
                }
                onDisconnected={() => {
                    if (!roomErrorRef.current) handleLeave();
                }}
                options={{
                    adaptiveStream: true,
                    dynacast: true,
                    videoCaptureDefaults: {
                        resolution: VideoPresets.h720.resolution,
                    },
                    publishDefaults: {
                        simulcast: true,
                        videoEncoding: VideoPresets.h720.encoding,
                        videoSimulcastLayers: [VideoPresets.h360],
                    },
                }}
                className="w-full h-full"
            >
                <StreamVideoStage mode={mode} roomError={roomError} />

                {!isBroadcaster && (
                    <>
                        <RoomAudioRenderer />
                        <StartAudio
                            label="TAP FOR AUDIO"
                            className="absolute bottom-3 left-3 bg-[#FFE600] text-black border-2 border-black px-3 py-1 font-display text-xs font-bold uppercase"
                        />
                    </>
                )}
            </LiveKitRoom>

            <button
                type="button"
                onClick={handleLeave}
                className="absolute top-3 right-3 z-10 bg-[#FF3366] text-white border-2 border-black px-3 py-1 font-display text-xs font-bold uppercase cursor-pointer"
            >
                {isBroadcaster ? "END STREAM" : "CLOSE"}
            </button>
        </div>
    );
}