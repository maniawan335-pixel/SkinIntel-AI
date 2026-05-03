import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Loader2, WifiOff, AlertCircle } from 'lucide-react';
import { getAgoraToken } from '../utils/api';

let AgoraRTC = null;
let AgoraRTM = null;

async function loadAgoraSdks() {
    if (!AgoraRTC) {
        const mod = await import('agora-rtc-sdk-ng');
        AgoraRTC = mod.default;
        AgoraRTC.setLogLevel(2);
    }
    if (!AgoraRTM) {
        const mod = await import('agora-rtm-sdk');
        AgoraRTM = mod.default;
    }
}

const AgoraConsultation = ({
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
    const rtcClientRef   = useRef(null);
    const rtmClientRef   = useRef(null);
    const rtmChannelRef  = useRef(null);
    const localAudioRef  = useRef(null);
    const localVideoRef  = useRef(null);
    const selfVideoRef   = useRef(null);
    const remoteVideoRef = useRef(null);

    const [connectionStatus, setConnectionStatus] = useState('idle');
    const [errorMsg, setErrorMsg]                 = useState('');
    const [remoteJoined, setRemoteJoined]         = useState(false);
    
    // Derived value instead of state to prevent re-renders
    const remoteUserName = userRole === 'vet' ? 'Pet Owner' : 'Veterinarian';
    
    // Fix 1: State for audio autoplay failure
    const [audioAutoplayFailed, setAudioAutoplayFailed] = useState(false);
    const [pendingAudioTrack, setPendingAudioTrack] = useState(null);

    const channelName = `skintel-apt-${appointment?.id}`;
    const rtcUid      = userRole === 'vet' ? 1 : 2;
    const reqRtmUid   = String(rtcUid);

    useEffect(() => {
        if (!chatSendRef) return;
        chatSendRef.current = async (text) => {
            if (rtmChannelRef.current && connectionStatus === 'connected') {
                try {
                    await rtmChannelRef.current.sendMessage({ text });
                } catch (e) {
                    console.warn('[Agora Chat] Send failed:', e);
                }
            }
        };
    }, [chatSendRef, connectionStatus]);

    useEffect(() => {
        if (!appointment?.id) return;
        let isMounted = true;

        const boot = async () => {
            try {
                setConnectionStatus('loading');
                onStatusChange?.('connecting');

                await loadAgoraSdks();
                if (!isMounted) return;

                const { rtcToken, rtmToken, appId, rtmUid } = await getAgoraToken(
                    channelName, rtcUid, reqRtmUid
                );
                if (!isMounted) return;

                // Codec optimization: changed to h264 for lower latency
                const rtcClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'h264' });
                
                // Network optimization: Agora parameters
                AgoraRTC.setParameter('SUBSCRIBE_TCC_ENABLE', true);
                AgoraRTC.setParameter('ENABLE_UNIFIED_COMMUNICATION', true);
                
                rtcClientRef.current = rtcClient;

                rtcClient.on('user-published', async (user, mediaType) => {
                    await rtcClient.subscribe(user, mediaType);
                    if (!isMounted) return;

                    if (mediaType === 'video') {
                        if (remoteVideoRef.current) {
                            user.videoTrack?.play(remoteVideoRef.current);
                        }
                        setRemoteJoined(true); // Moved after play() and removed redundant setRemoteUserName
                    }
                    if (mediaType === 'audio') {
                        try {
                            user.audioTrack?.play();
                        } catch (e) {
                            console.warn('[AgoraConsultation] Autoplay blocked', e);
                            setAudioAutoplayFailed(true);
                            setPendingAudioTrack(user.audioTrack);
                        }
                    }
                });

                rtcClient.on('user-unpublished', (user, mediaType) => {
                });

                rtcClient.on('user-left', () => {
                    if (isMounted) {
                        setRemoteJoined(false);
                    }
                });

                await rtcClient.join(appId, channelName, rtcToken, rtcUid);
                if (!isMounted) return;

                // Fix 4: Set audio parameter after join and before publish
                AgoraRTC.setParameter("AUDIO_VOLUME_INDICATION_INTERVAL", 200);

                let audioTrack = null;
                let videoTrack = null;
                
                try {
                    const tracks = await AgoraRTC.createMicrophoneAndCameraTracks();
                    audioTrack = tracks[0];
                    videoTrack = tracks[1];
                } catch (mediaErr) {
                    console.warn('[AgoraConsultation] Could not access camera/mic:', mediaErr);
                    try {
                        audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
                    } catch (audioErr) {
                        console.error('[AgoraConsultation] Could not access mic either:', audioErr);
                    }
                }

                localAudioRef.current = audioTrack;
                localVideoRef.current = videoTrack;

                const tracksToPublish = [];

                if (videoTrack) {
                    if (selfVideoRef.current) {
                        videoTrack.play(selfVideoRef.current);
                    }
                    videoTrack.setMuted(isVideoOff);
                    
                    // Video encoding configuration for optimal performance
                    await videoTrack.setEncoderConfiguration({
                        width: 640,
                        height: 480,
                        frameRate: 24,
                        bitrateMin: 400,
                        bitrateMax: 800,
                    });
                    
                    tracksToPublish.push(videoTrack);
                }

                if (audioTrack) {
                    audioTrack.setMuted(isMuted);
                    tracksToPublish.push(audioTrack);
                }

                if (tracksToPublish.length > 0) {
                    await rtcClient.publish(tracksToPublish);
                }
                if (!isMounted) return;

                try {
                    // RTM Chat fix for agora-rtm-sdk v1.5.1
                    const rtmClient = AgoraRTM.createInstance(appId);
                    rtmClientRef.current = rtmClient;

                    if (!rtmToken || !rtmUid) {
                        throw new Error('RTM token or UID is missing');
                    }

                    // Login with exact rtmUid and rtmToken from backend
                    await rtmClient.login({
                        uid: rtmUid,        // must be string "1" or "2"
                        token: rtmToken,    // token from Django backend
                    });

                    // Create and join channel
                    const channel = rtmClient.createChannel(channelName);
                    rtmChannelRef.current = channel;

                    channel.on('ChannelMessage', (message, memberId) => {
                        onChatMessage?.({
                            id: Date.now(),
                            text: message.text,
                            sender: 'remote',
                            senderName: memberId === '1' ? 'Veterinarian' : 'Pet Owner',
                            time: new Date().toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                            }),
                        });
                    });

                    await channel.join();
                } catch (rtmErr) {
                    console.warn('[AgoraConsultation] Chat signaling failed to connect.', rtmErr);
                }
                if (!isMounted) return;

                setConnectionStatus('connected');
                onStatusChange?.('connected');
                onConnected?.();

            } catch (err) {
                console.error('[AgoraConsultation] boot error:', err);
                if (isMounted) {
                    const msg = err?.message || String(err);
                    setErrorMsg(`Connection failed: ${msg}`);
                    setConnectionStatus('error');
                    onStatusChange?.('error');
                }
            }
        };

        boot();

        return () => {
            isMounted = false;
            (async () => {
                try {
                    localAudioRef.current?.close();
                    localVideoRef.current?.close();
                    if (rtcClientRef.current) await rtcClientRef.current.leave();
                    if (rtmChannelRef.current) await rtmChannelRef.current.leave();
                    if (rtmClientRef.current) await rtmClientRef.current.logout();
                } catch (_) { }
            })();
        };
    }, [appointment?.id]);

    useEffect(() => {
        localAudioRef.current?.setMuted(isMuted);
    }, [isMuted]);

    useEffect(() => {
        localVideoRef.current?.setMuted(isVideoOff);
    }, [isVideoOff]);

    // Fix 1: Click handler for the container to retry audio play
    const handleContainerClick = () => {
        if (audioAutoplayFailed && pendingAudioTrack) {
            try {
                pendingAudioTrack.play();
                setAudioAutoplayFailed(false);
                setPendingAudioTrack(null);
            } catch (e) {
                console.warn('[AgoraConsultation] Failed to play audio on click:', e);
            }
        }
    };

    return (
        <div 
            className="relative w-full h-full bg-gray-900 rounded-3xl overflow-hidden cursor-pointer"
            onClick={handleContainerClick}
        >
            {/* Fix 1: Autoplay failed banner */}
            {audioAutoplayFailed && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm shadow-lg z-30 animate-pulse text-center">
                    Click anywhere on the video to enable audio
                </div>
            )}

            <div
                ref={remoteVideoRef}
                className="w-full h-full"
                style={{ background: '#111827' }}
            />

            <div className="absolute bottom-4 right-4 w-36 h-36 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-gray-800 transition-all hover:scale-105 group z-10">
                <div
                    ref={selfVideoRef}
                    className={`w-full h-full transition-opacity ${isVideoOff ? 'opacity-0' : 'opacity-100'}`}
                />
                {isVideoOff && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-300 gap-1">
                        <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold uppercase">
                            {(userName || 'Y').charAt(0)}
                        </div>
                        <span className="text-xs text-gray-400">Cam Off</span>
                    </div>
                )}
                {isMuted && (
                    <div className="absolute top-2 right-2 bg-red-500/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        MUTED
                    </div>
                )}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-bold truncate block">
                        {userName || 'You'}
                    </span>
                </div>
            </div>

            {connectionStatus === 'connected' && (
                <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-red-600/90 text-white text-xs font-bold px-2 py-1 rounded-lg z-10">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                </div>
            )}

            {remoteJoined && remoteUserName && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-sm font-bold border border-white/10 z-10">
                    <span>{remoteUserName}</span>
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </div>
            )}

            {(connectionStatus === 'idle' || connectionStatus === 'loading') && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gray-900 z-20">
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
            )}

            {connectionStatus === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gray-900 px-6 z-20">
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
            )}

            {connectionStatus === 'connected' && !remoteJoined && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 z-10">
                    <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center mb-4 animate-pulse">
                        <WifiOff size={32} className="text-gray-400" />
                    </div>
                    <p className="text-white font-bold text-lg">Waiting for other participant…</p>
                    <p className="text-gray-400 text-sm mt-1">
                        {userRole === 'vet'
                            ? 'Waiting for the pet owner to join'
                            : 'Waiting for the vet to join'}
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
        </div>
    );
};

export default AgoraConsultation;
