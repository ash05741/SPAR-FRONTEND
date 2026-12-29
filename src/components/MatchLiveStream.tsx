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
import { Maximize2, Minimize2, Scan, SwitchCamera } from "lucide-react";
import {
    ConnectionState,
    LocalVideoTrack,
    Track,
    VideoPresets,
} from "livekit-client";

type CameraFacingMode = "environment" | "user";
type VideoFitMode = "contain" | "cover";

// Crisp 720p30 capture and ~2.2 Mbps max bitrate so fast sparring stays sharp
const HD_CAPTURE_RESOLUTION = {
    width: VideoPresets.h720.resolution.width,
    height: VideoPresets.h720.resolution.height,
    frameRate: 30,
};
const HD_VIDEO_ENCODING = {
    maxBitrate: 2_200_000,
    maxFramerate: 30,
};

interface FullscreenDocument extends Document {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLDivElement {
    webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebKitVideoElement extends HTMLVideoElement {
    webkitEnterFullscreen?: () => void;
    webkitExitFullscreen?: () => void;
}

interface OrientationWithLock {
    lock?: (orientation: "landscape" | "portrait" | "any") => Promise<void>;
    unlock?: () => void;
}

interface MatchLiveStreamProps {
    wsUrl: string;
    token: string;
    mode: "broadcast" | "view";
    onLeave: () => void;
}

function StreamVideoStage({
    mode,
    roomError,
    fitMode,
}: {
    mode: "broadcast" | "view";
    roomError: string | null;
    fitMode: VideoFitMode;
}) {
    const isBroadcaster = mode === "broadcast";
    const connectionState = useConnectionState();
    const { localParticipant } = useLocalParticipant();
    const tracks = useTracks(
        [{ source: Track.Source.Camera, withPlaceholder: false }],
        { onlySubscribed: !isBroadcaster }
    );

    const [facingMode, setFacingMode] = useState<CameraFacingMode>("environment");
    const [switchingCamera, setSwitchingCamera] = useState(false);
    const [mediaError, setMediaError] = useState<string | null>(null);
    const [micWarning, setMicWarning] = useState<string | null>(null);
    const [retryTick, setRetryTick] = useState(0);
    const facingModeRef = useRef<CameraFacingMode>("environment");
    facingModeRef.current = facingMode;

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

            const desiredFacing = facingModeRef.current;

            try {
                try {
                    await localParticipant.setCameraEnabled(true, {
                        facingMode: desiredFacing,
                        resolution: HD_CAPTURE_RESOLUTION,
                    });
                } catch (err) {
                    // Avoid OverconstrainedError on devices without the requested lens (e.g. desktop webcams)
                    if (
                        err instanceof Error &&
                        err.name === "OverconstrainedError"
                    ) {
                        await localParticipant.setCameraEnabled(true, {
                            resolution: HD_CAPTURE_RESOLUTION,
                        });
                    } else {
                        throw err;
                    }
                }

                // Sync displayed facingMode with what the hardware actually provided
                const camTrack = localParticipant.getTrackPublication(
                    Track.Source.Camera
                )?.videoTrack;
                const reportedFacing = camTrack?.mediaStreamTrack
                    ?.getSettings?.()
                    .facingMode;
                if (
                    !cancelled &&
                    (reportedFacing === "user" || reportedFacing === "environment")
                ) {
                    setFacingMode(reportedFacing);
                }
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

    const handleSwitchCamera = async () => {
        if (!isBroadcaster || switchingCamera) return;
        const nextMode: CameraFacingMode =
            facingMode === "environment" ? "user" : "environment";

        setSwitchingCamera(true);
        setMediaError(null);
        try {
            const camPub = localParticipant.getTrackPublication(Track.Source.Camera);
            const existingTrack = camPub?.videoTrack;

            if (existingTrack instanceof LocalVideoTrack) {
                await existingTrack.restartTrack({
                    facingMode: nextMode,
                    resolution: HD_CAPTURE_RESOLUTION,
                });
            } else {
                await localParticipant.setCameraEnabled(true, {
                    facingMode: nextMode,
                    resolution: HD_CAPTURE_RESOLUTION,
                });
            }

            const activeTrack = localParticipant.getTrackPublication(
                Track.Source.Camera
            )?.videoTrack;
            const reportedFacing = activeTrack?.mediaStreamTrack
                ?.getSettings?.()
                .facingMode;
            setFacingMode(
                reportedFacing === "user" || reportedFacing === "environment"
                    ? reportedFacing
                    : nextMode
            );
        } catch (err) {
            // Gracefully avoid leaving the broadcaster with a dead track on OverconstrainedError
            if (err instanceof Error && err.name === "OverconstrainedError") {
                try {
                    const camTrack = localParticipant.getTrackPublication(
                        Track.Source.Camera
                    )?.videoTrack;
                    if (camTrack instanceof LocalVideoTrack) {
                        await camTrack.restartTrack({
                            resolution: HD_CAPTURE_RESOLUTION,
                        });
                    }
                } catch (fallbackErr) {
                    console.warn("[MatchLiveStream] Camera fallback warning:", fallbackErr);
                }
                setMicWarning("Requested camera not available on this device");
            } else {
                console.error("[MatchLiveStream] Switch camera error:", err);
                const msg =
                    err instanceof Error
                        ? `${err.name}: ${err.message}`
                        : "Could not switch camera.";
                setMediaError(msg);
            }
        } finally {
            setSwitchingCamera(false);
        }
    };

    const cameraTrack = tracks
        .filter(isTrackReference)
        .find((t) =>
            isBroadcaster ? t.participant.isLocal : !t.participant.isLocal
        );

    const shouldMirror = isBroadcaster && facingMode === "user";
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
                className={[
                    "w-full h-full",
                    fitMode === "contain" ? "object-contain" : "object-cover",
                ].join(" ")}
                style={{ transform: shouldMirror ? "scaleX(-1)" : "none" }}
            />
            {isBroadcaster && (
                <button
                    type="button"
                    disabled={switchingCamera}
                    onClick={() => void handleSwitchCamera()}
                    aria-label={
                        facingMode === "environment"
                            ? "Switch to front camera"
                            : "Switch to rear camera"
                    }
                    className="absolute top-3 left-3 z-10 bg-[#FFE600] hover:bg-[#00F0FF] disabled:opacity-60 text-black border-2 border-black px-2.5 py-1 font-display text-[11px] font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                    <SwitchCamera className="w-3.5 h-3.5" strokeWidth={2.6} />
                    {switchingCamera
                        ? "SWITCHING…"
                        : facingMode === "environment"
                          ? "REAR CAM"
                          : "FRONT CAM"}
                </button>
            )}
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
    const containerRef = useRef<HTMLDivElement | null>(null);
    const hasLeftRef = useRef(false);
    const roomErrorRef = useRef<string | null>(null);
    const [roomError, setRoomError] = useState<string | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [fitMode, setFitMode] = useState<VideoFitMode>(
        isBroadcaster ? "cover" : "contain"
    );

    const safeUnlockOrientation = () => {
        try {
            const orientation = screen.orientation as OrientationWithLock | undefined;
            orientation?.unlock?.();
        } catch {
            // Orientation unlock not supported or disallowed on this browser
        }
    };

    const safeLockLandscape = async () => {
        try {
            const orientation = screen.orientation as OrientationWithLock | undefined;
            await orientation?.lock?.("landscape");
        } catch {
            // Mobile desktop/Safari browsers may reject orientation lock safely
        }
    };

    useEffect(() => {
        const doc = document as FullscreenDocument;
        const onFsChange = () => {
            const active = Boolean(
                doc.fullscreenElement || doc.webkitFullscreenElement
            );
            setIsFullscreen(active);
            if (!active) {
                safeUnlockOrientation();
            }
        };

        document.addEventListener("fullscreenchange", onFsChange);
        document.addEventListener("webkitfullscreenchange", onFsChange);
        return () => {
            document.removeEventListener("fullscreenchange", onFsChange);
            document.removeEventListener("webkitfullscreenchange", onFsChange);
            safeUnlockOrientation();
        };
    }, []);

    const handleToggleFullscreen = async () => {
        const doc = document as FullscreenDocument;
        const el = containerRef.current as FullscreenElement | null;
        if (!el) return;

        try {
            if (doc.fullscreenElement || doc.webkitFullscreenElement) {
                if (doc.exitFullscreen) {
                    await doc.exitFullscreen();
                } else if (doc.webkitExitFullscreen) {
                    await doc.webkitExitFullscreen();
                }
                safeUnlockOrientation();
                return;
            }

            if (el.requestFullscreen) {
                await el.requestFullscreen();
                await safeLockLandscape();
            } else if (el.webkitRequestFullscreen) {
                await el.webkitRequestFullscreen();
                await safeLockLandscape();
            } else {
                // iOS Safari fallback: enter native fullscreen on the inner <video> element
                const videoEl = el.querySelector(
                    "video"
                ) as WebKitVideoElement | null;
                videoEl?.webkitEnterFullscreen?.();
            }
        } catch (err) {
            console.warn("[MatchLiveStream] Fullscreen warning:", err);
        }
    };

    const reportError = (msg: string) => {
        roomErrorRef.current = msg;
        setRoomError(msg);
        console.error("[MatchLiveStream]", msg);
    };

    const handleLeave = () => {
        if (hasLeftRef.current) return;
        hasLeftRef.current = true;
        safeUnlockOrientation();
        onLeave();
    };

    return (
        <div
            ref={containerRef}
            className={
                isFullscreen
                    ? "relative w-full h-full bg-black overflow-hidden flex items-center justify-center"
                    : "relative w-full aspect-video bg-black border-[3px] border-black shadow-[4px_4px_0px_#000] overflow-hidden"
            }
        >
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
                        facingMode: "environment",
                        resolution: HD_CAPTURE_RESOLUTION,
                    },
                    publishDefaults: {
                        simulcast: true,
                        videoEncoding: HD_VIDEO_ENCODING,
                        videoSimulcastLayers: [VideoPresets.h360],
                    },
                }}
                className="w-full h-full"
            >
                <StreamVideoStage
                    mode={mode}
                    roomError={roomError}
                    fitMode={fitMode}
                />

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

            {!isBroadcaster && (
                <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() =>
                            setFitMode((m) => (m === "contain" ? "cover" : "contain"))
                        }
                        aria-label={
                            fitMode === "contain"
                                ? "Fill video frame"
                                : "Fit full video frame"
                        }
                        className="bg-[#00F0FF] hover:bg-[#FFE600] text-black border-2 border-black px-2.5 py-1 font-display text-[11px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                        <Scan className="w-3.5 h-3.5" strokeWidth={2.6} />
                        {fitMode === "contain" ? "FIT" : "FILL"}
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleToggleFullscreen()}
                        aria-label={
                            isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                        }
                        className="bg-[#FFE600] hover:bg-[#00F0FF] text-black border-2 border-black px-2.5 py-1 font-display text-[11px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                        {isFullscreen ? (
                            <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.6} />
                        ) : (
                            <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.6} />
                        )}
                        {isFullscreen ? "EXIT" : "FULL"}
                    </button>
                </div>
            )}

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