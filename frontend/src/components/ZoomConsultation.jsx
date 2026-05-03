/**
 * ZoomConsultation.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Real-time video + chat powered by the Zoom Video SDK.
 *
 * Props:
 *   appointment    – the full appointment object (needs .id)
 *   userRole       – 'vet' | 'owner'
 *   userName       – display name for this user
 *   isMuted        – controlled mute state from parent
 *   isVideoOff     – controlled video-off state from parent
 *   onConnected    – callback when Zoom session is live
 *   onDisconnected – callback when session ends
 *   onChatMessage  – callback(msgObj) when a Zoom chat message arrives
 *   onStatusChange – callback('connecting'|'connected'|'ended'|'error')
 *   chatSendRef    – ref that parent can call .current(text) to send a chat message
 * ─────────────────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { getZoomToken } from '../utils/api';
import { Loader2, WifiOff, AlertCircle } from 'lucide-react';

// ─── Zoom SDK lazy import (heavy, ~2 MB) ─────────────────────────────────────
let ZoomVideo = null;
let VideoQuality = null;
async function loadZoomSDK() {
    if (!ZoomVideo) {
        const mod = await import('@zoom/videosdk');
        ZoomVideo = mod.default;
        VideoQuality = mod.VideoQuality;
    }
    return ZoomVideo;
}

// Video quality 360p
const VIDEO_QUALITY = 2;

// Helper: retry an async fn up to `times` with a delay between attempts
async function retry(fn, times = 3, delayMs = 500) {
    for (let i = 0; i < times; i++) {
        try {
            return await fn();
        } catch (e) {
            if (i === times - 1) throw e;
            await new Promise(r => setTimeout(r, delayMs));
        }
    }
}

const ZoomConsultation = ({
    appointment,
    userRole,
    userName,
    isMuted,
    isVideoOff,
    onConnected,
    onDisconnected,
    onChatMessage,
    onStatusChange,
    chatSendRef,
}) => {
    const clientRef        = useRef(null);
    const streamRef        = useRef(null);
    const chatClientRef    = useRef(null);
    const remoteVideoRef   = useRef(null);  // <video> for remote participant
    const selfVideoRef     = useRef(null);  // <video> for self (PiP)

    const [connectionStatus, setConnectionStatus] = useState('idle'); // idle | loading | connected | error
    const [errorMsg,          setErrorMsg]         = useState('');
    const [remoteUserName,    setRemoteUserName]    = useState('');
    const [remoteJoined,      setRemoteJoined]      = useState(false);
    const [selfUserId,        setSelfUserId]         = useState(null);

    const sessionName = `skintel-apt-${appointment?.id}`;
    const roleType    = userRole === 'vet' ? 1 : 0;

    // ─── Expose chat send to parent via ref ────────────────────────────────
    useEffect(() => {
        if (chatSendRef) {
            chatSendRef.current = (text) => {
                if (chatClientRef.current && connectionStatus === 'connected') {
                    try {
                        chatClientRef.current.sendToAll(text);
                    } catch (e) {
                        console.warn('[Zoom Chat] Send failed:', e);
                    }
                }
            };
        }
    }, [chatSendRef, connectionStatus]);

    // ─── Attach remote video to a <video> element (with retry) ───────────
    const attachRemoteVideo = useCallback(async (userId) => {
        if (!streamRef.current || !remoteVideoRef.current) return;
        await retry(async () => {
            await streamRef.current.attachVideo(
                userId,
                VideoQuality ? VideoQuality.Video_360P : VIDEO_QUALITY,
                remoteVideoRef.current
            );
        }, 4, 800).catch(e =>
            console.warn('[Zoom Video] attachVideo remote failed for', userId, ':', e)
        );
    }, []);

    // ─── Attach self video (with retry) ───────────────────────────────────
    const attachSelfVideo = useCallback(async (userId) => {
        if (!streamRef.current || !selfVideoRef.current) return;
        await retry(async () => {
            await streamRef.current.attachVideo(
                userId,
                VideoQuality ? VideoQuality.Video_90P : 1,
                selfVideoRef.current
            );
        }, 4, 800).catch(e =>
            console.warn('[Zoom Video] attachVideo self failed:', e)
        );
    }, []);

    // ─── Bootstrap Zoom session ────────────────────────────────────────────
    useEffect(() => {
        if (!appointment?.id) return;

        let isMounted = true;
        let zoomClient = null;

        const boot = async () => {
            try {
                setConnectionStatus('loading');
                onStatusChange?.('connecting');

                // 1. Load SDK
                const SDK = await loadZoomSDK();

                // 2. Create client and initialise
                zoomClient = SDK.createClient();
                await zoomClient.init('en-US', 'Global', {
                    patchJsMedia: true,
                    enforceMultipleVideos: true,
                });
                clientRef.current = zoomClient;

                // 3. Fetch secure JWT from backend
                const token = await getZoomToken(sessionName, roleType);
                if (!isMounted) return;

                // 4. Join session
                await zoomClient.join(sessionName, token, userName || 'User');
                if (!isMounted) return;

                const stream = zoomClient.getMediaStream();
                streamRef.current = stream;

                const chatClient = zoomClient.getChatClient();
                chatClientRef.current = chatClient;

                const me = zoomClient.getCurrentUserInfo();
                setSelfUserId(me?.userId);

                // 5. Set connected state IMMEDIATELY so the UI loads
                setConnectionStatus('connected');
                onStatusChange?.('connected');
                onConnected?.();

                // 6. Start audio (unmuted by default, in background to prevent blocking)
                stream.startAudio().catch(e => {
                    console.warn('[Zoom Audio] startAudio failed or blocked:', e);
                });

                // 7. Start video (if not off) — wait 300ms for stream to be ready, then attach
                if (!isVideoOff) {
                    stream.startVideo()
                        .then(() => {
                            // Give the SDK a moment to initialise the video track
                            setTimeout(() => {
                                if (me?.userId) attachSelfVideo(me.userId);
                            }, 300);
                        })
                        .catch(e => console.warn('[Zoom Video] startVideo self failed:', e));
                }

                // 8. Render any already-present remote participants
                const allUsers = zoomClient.getAllUser();
                const others = allUsers.filter(u => u.userId !== me?.userId);
                if (others.length > 0) {
                    const remote = others[0];
                    setRemoteUserName(remote.displayName || 'Participant');
                    setRemoteJoined(true);
                    if (remote.bVideoOn) {
                        attachRemoteVideo(remote.userId);
                    }
                }

                // 9. Register event listeners ───────────────────────────────

                // Remote user joins
                zoomClient.on('user-added', (participants) => {
                    if (!isMounted) return;
                    participants.forEach(p => {
                        if (p.userId !== me?.userId) {
                            setRemoteUserName(p.displayName || 'Participant');
                            setRemoteJoined(true);
                            if (p.bVideoOn) attachRemoteVideo(p.userId);
                        }
                    });
                });

                // Remote user leaves
                zoomClient.on('user-removed', (participants) => {
                    if (!isMounted) return;
                    participants.forEach(p => {
                        if (p.userId !== me?.userId) {
                            setRemoteJoined(false);
                            setRemoteUserName('');
                        }
                    });
                });

                // Remote video started/stopped
                // Note: Zoom SDK 2.4.x uses 'peer-video-state-change'
                const onVideoChange = async (payload) => {
                    if (!isMounted) return;
                    const userId = payload.userId ?? payload.id;
                    const action  = payload.action ?? payload.state;
                    if (userId !== me?.userId) {
                        if (action === 'Start' || action === 'Active') {
                            // Small delay so the stream is ready before attaching
                            setTimeout(() => attachRemoteVideo(userId), 300);
                        }
                    }
                };
                // Handle both event names across SDK versions
                zoomClient.on('peer-video-state-change', onVideoChange);
                zoomClient.on('video-active-change', onVideoChange);

                // Incoming chat messages
                zoomClient.on('chat-on-message', (payload) => {
                    if (!isMounted) return;
                    if (onChatMessage) {
                        onChatMessage({
                            id: Date.now(),
                            text: payload.message,
                            sender: 'remote',
                            senderName: payload.sender?.name || remoteUserName || 'Participant',
                            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        });
                    }
                });

            } catch (err) {
                console.error('[ZoomConsultation] boot error:', err);
                if (isMounted) {
                    const msg = typeof err === 'object' ? JSON.stringify(err) : String(err);
                    setErrorMsg(msg.includes('401') ? 'Invalid Zoom token. Please check credentials.' : `Connection failed: ${msg}`);
                    setConnectionStatus('error');
                    onStatusChange?.('error');
                }
            }
        };

        boot();

        return () => {
            isMounted = false;
            // Cleanup on unmount
            if (zoomClient) {
                try { zoomClient.leave(); } catch (_) {}
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appointment?.id]);

    // ─── React to isMuted changes from parent ──────────────────────────────
    useEffect(() => {
        if (connectionStatus !== 'connected' || !streamRef.current) return;
        try {
            if (isMuted) {
                streamRef.current.muteAudio();
            } else {
                streamRef.current.unmuteAudio();
            }
        } catch (e) {
            console.warn('[Zoom Audio] mute toggle:', e);
        }
    }, [isMuted, connectionStatus]);

    // ─── React to isVideoOff changes from parent ───────────────────────────
    useEffect(() => {
        if (connectionStatus !== 'connected' || !streamRef.current) return;
        const toggleVideo = async () => {
            try {
                if (isVideoOff) {
                    await streamRef.current.stopVideo();
                } else {
                    await streamRef.current.startVideo();
                    if (selfUserId) attachSelfVideo(selfUserId);
                }
            } catch (e) {
                console.warn('[Zoom Video] toggle:', e);
            }
        };
        toggleVideo();
    }, [isVideoOff, connectionStatus, selfUserId, attachSelfVideo]);

    // ─── Render ────────────────────────────────────────────────────────────

    if (connectionStatus === 'idle' || connectionStatus === 'loading') {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4 bg-gray-900 rounded-3xl">
                <div className="relative">
                    <div className="w-20 h-20 rounded-full bg-orange-500/20 flex items-center justify-center animate-pulse">
                        <div className="w-12 h-12 rounded-full bg-orange-500/40 flex items-center justify-center">
                            <Loader2 size={28} className="text-orange-400 animate-spin" />
                        </div>
                    </div>
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-lg">Connecting to session…</p>
                    <p className="text-gray-400 text-sm mt-1">Setting up secure video call</p>
                </div>
                <div className="flex gap-1.5 mt-2">
                    {[0, 1, 2].map(i => (
                        <div
                            key={i}
                            className="w-2 h-2 rounded-full bg-orange-500 animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }}
                        />
                    ))}
                </div>
            </div>
        );
    }

    if (connectionStatus === 'error') {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4 bg-gray-900 rounded-3xl px-6">
                <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                    <AlertCircle size={32} className="text-red-400" />
                </div>
                <div className="text-center">
                    <p className="text-white font-bold text-lg mb-2">Connection Failed</p>
                    <p className="text-gray-400 text-sm leading-relaxed max-w-xs">{errorMsg}</p>
                </div>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-2 px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-sm transition-colors"
                >
                    Retry
                </button>
            </div>
        );
    }

    // ─── Connected state ───────────────────────────────────────────────────
    return (
        <div className="relative w-full h-full bg-gray-900 rounded-3xl overflow-hidden">

            {/* ── Remote video (main) ───────────────────────────────────── */}
            <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
            />

            {/* Waiting overlay when remote hasn't joined yet */}
            {!remoteJoined && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/95">
                    <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center mb-4 animate-pulse">
                        <WifiOff size={32} className="text-gray-400" />
                    </div>
                    <p className="text-white font-bold text-lg">Waiting for other participant…</p>
                    <p className="text-gray-400 text-sm mt-1">
                        {userRole === 'vet' ? 'Waiting for the pet owner to join' : 'Waiting for the vet to join'}
                    </p>
                    <div className="flex gap-1.5 mt-4">
                        {[0, 1, 2].map(i => (
                            <div
                                key={i}
                                className="w-2 h-2 rounded-full bg-orange-500 animate-bounce"
                                style={{ animationDelay: `${i * 0.15}s` }}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Remote participant name badge */}
            {remoteJoined && remoteUserName && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-sm font-bold border border-white/10">
                    <span>{remoteUserName}</span>
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </div>
            )}

            {/* ── Self video (PiP) ─────────────────────────────────────────── */}
            <div className="absolute bottom-4 right-4 w-36 h-36 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-gray-800 transition-all hover:scale-105 group">
                <video
                    ref={selfVideoRef}
                    autoPlay
                    playsInline
                    muted          /* always mute self-view to avoid feedback */
                    className={`w-full h-full object-cover ${isVideoOff ? 'opacity-0' : 'opacity-100'} transition-opacity`}
                />
                {isVideoOff && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-300 gap-1">
                        <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold uppercase">
                            {(userName || 'Y').charAt(0)}
                        </div>
                        <span className="text-xs text-gray-400">Cam Off</span>
                    </div>
                )}
                {/* Muted indicator on self-view */}
                {isMuted && (
                    <div className="absolute top-2 right-2 bg-red-500/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        MUTED
                    </div>
                )}
                {/* Self name label */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-bold truncate block">{userName || 'You'}</span>
                </div>
            </div>

            {/* LIVE badge */}
            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-red-600/90 text-white text-xs font-bold px-2 py-1 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
            </div>
        </div>
    );
};

export default ZoomConsultation;
