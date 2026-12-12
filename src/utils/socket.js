let ioInstance = null;

export const setSocketServer = (io) => {
    ioInstance = io;
};

export const getSocketServer = () => ioInstance;

export const emitToUser = (userId, event, payload) => {
    if (!ioInstance || !userId) return;
    try {
        ioInstance.to(`user:${userId}`).emit(event, payload);
    } catch (error) {
        console.error(`Socket emit failed for user ${userId}:`, error.message);
    }
};
