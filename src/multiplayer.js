import { MP_CONFIG } from './mpConfig.js?v=21';

/**
 * Lightweight 2-player real-time sync (Girl & Boy) over Supabase Realtime (Broadcast + Presence)
 * or Render WebSocket server. Gracefully runs in offline solo mode if no backend is configured yet.
 */
export function createMultiplayer() {
  let myRole = 'girl'; // 'girl' | 'boy'
  let partnerOnline = false;
  let channel = null;
  let ws = null;
  let lastSendTs = 0;
  let callbacks = {};

  function getParams() {
    const p = new URLSearchParams(window.location.search);
    return {
      sbUrl: p.get('sbUrl') || MP_CONFIG.SUPABASE_URL,
      sbKey: p.get('sbKey') || MP_CONFIG.SUPABASE_ANON_KEY,
      wsUrl: p.get('wsUrl') || MP_CONFIG.WS_URL,
      room: p.get('room') || MP_CONFIG.ROOM_NAME || 'pradera-anio-nuevo-2027',
    };
  }

  function setPartnerOnline(val) {
    if (partnerOnline === val) return;
    partnerOnline = val;
    if (val && callbacks.onPartnerJoin) callbacks.onPartnerJoin();
    if (!val && callbacks.onPartnerLeave) callbacks.onPartnerLeave();
    if (callbacks.onStatus) callbacks.onStatus(val ? 'online_2' : 'online_1');
  }

  async function connect(opts) {
    myRole = opts.role || 'girl';
    callbacks = opts || {};
    const { sbUrl, sbKey, wsUrl, room } = getParams();

    // 1. Supabase Realtime (Broadcast + Presence) — zero backend server needed!
    if (sbUrl && sbKey) {
      try {
        if (callbacks.onStatus) callbacks.onStatus('connecting');
        const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
        const sb = createClient(sbUrl, sbKey, {
          realtime: { params: { eventsPerSecond: 20 } }
        });

        channel = sb.channel(room, {
          config: {
            broadcast: { self: false },
            presence: { key: myRole },
          }
        });

        channel
          .on('presence', { event: 'sync' }, () => {
            const state = channel.presenceState();
            const otherRole = myRole === 'girl' ? 'boy' : 'girl';
            setPartnerOnline(!!(state[otherRole] && state[otherRole].length > 0));
          })
          .on('broadcast', { event: 'pos' }, ({ payload }) => {
            if (!payload || payload.role === myRole) return;
            setPartnerOnline(true);
            if (callbacks.onPartnerPos) callbacks.onPartnerPos(payload);
          })
          .on('broadcast', { event: 'dance_vote' }, ({ payload }) => {
            if (!payload || payload.role === myRole) return;
            if (callbacks.onDanceVote) callbacks.onDanceVote(payload);
          })
          .on('broadcast', { event: 'fireworks' }, ({ payload }) => {
            if (!payload || payload.role === myRole) return;
            if (callbacks.onFireworksTrigger) callbacks.onFireworksTrigger(payload);
          });

        channel.subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({ role: myRole, at: Date.now() });
            if (callbacks.onStatus) callbacks.onStatus(partnerOnline ? 'online_2' : 'online_1');
          }
        });
        return;
      } catch (err) {
        console.warn('Supabase Realtime connection failed, running in solo mode:', err);
      }
    }

    // 2. Render WebSocket Server fallback (if WS_URL is set)
    if (wsUrl) {
      try {
        if (callbacks.onStatus) callbacks.onStatus('connecting');
        const fullWs = `${wsUrl}${wsUrl.includes('?') ? '&' : '?'}room=${encodeURIComponent(room)}&role=${myRole}`;
        ws = new WebSocket(fullWs);
        ws.onopen = () => {
          if (callbacks.onStatus) callbacks.onStatus('online_1');
        };
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'presence') {
              const otherRole = myRole === 'girl' ? 'boy' : 'girl';
              setPartnerOnline(Array.isArray(msg.roles) && msg.roles.includes(otherRole));
            } else if (msg.type === 'pos' && msg.role !== myRole) {
              setPartnerOnline(true);
              if (callbacks.onPartnerPos) callbacks.onPartnerPos(msg);
            } else if (msg.type === 'dance_vote' && msg.role !== myRole) {
              if (callbacks.onDanceVote) callbacks.onDanceVote(msg);
            } else if (msg.type === 'fireworks' && msg.role !== myRole) {
              if (callbacks.onFireworksTrigger) callbacks.onFireworksTrigger(msg);
            }
          } catch (_) {}
        };
        ws.onclose = () => {
          setPartnerOnline(false);
          if (callbacks.onStatus) callbacks.onStatus('solo');
        };
        return;
      } catch (_) {}
    }

    if (callbacks.onStatus) callbacks.onStatus('solo');
  }

  function send(event, payload) {
    const data = { ...payload, role: myRole };
    if (channel) {
      channel.send({ type: 'broadcast', event, payload: data });
    } else if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: event, ...data }));
    }
  }

  function sendPos(state) {
    const now = performance.now();
    if (now - lastSendTs < 65) return; // ~15 Hz smooth sync
    lastSendTs = now;
    send('pos', state);
  }

  function sendDanceVote(accepted) {
    send('dance_vote', { accepted: !!accepted });
  }

  function sendFireworksTrigger() {
    send('fireworks', { at: Date.now() });
  }

  return {
    connect,
    sendPos,
    sendDanceVote,
    sendFireworksTrigger,
    getRole() { return myRole; },
    isPartnerOnline() { return partnerOnline; },
  };
}
