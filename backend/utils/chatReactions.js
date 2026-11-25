// Reactions are stored as ChatMessage rows with mediaType = 'reaction',
// message = emoji, mediaUrl = WhatsApp message id of the reacted message.
// This folds them into `reactions` on the target message so every chat UI
// shows them as small emoji badges instead of separate bubbles.
const attachReactions = (messages = []) => {
    const reactionRows = messages.filter(m => m.mediaType === 'reaction');
    if (reactionRows.length === 0) return messages.map(m => ({ ...m, reactions: [] }));

    // latest reaction per (target, side) wins; empty emoji = removed
    const latest = new Map();
    reactionRows.forEach(r => {
        const key = `${r.mediaUrl}|${r.direction}`;
        const prev = latest.get(key);
        if (!prev || new Date(r.createdAt) >= new Date(prev.createdAt)) latest.set(key, r);
    });

    const byTarget = new Map();
    latest.forEach(r => {
        if (!r.message) return;
        const list = byTarget.get(r.mediaUrl) || [];
        list.push({ emoji: r.message, from: r.direction === 'inbound' ? 'customer' : 'staff', by: r.senderName || null });
        byTarget.set(r.mediaUrl, list);
    });

    return messages
        .filter(m => m.mediaType !== 'reaction')
        .map(m => ({ ...m, reactions: (m.metaMessageId && byTarget.get(m.metaMessageId)) || [] }));
};

module.exports = { attachReactions };
