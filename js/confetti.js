/**
 * ConfettiEffect class for Kids Star Rewards PWA
 * Wraps the canvas-confetti library to trigger delightful celebration animations when tasks are awarded.
 */

export class ConfettiEffect {
    constructor() {
        // No special configuration needed upon instantiation
    }

    /**
     * Trigger a confetti celebration animation on the screen.
     * Checks if the global `confetti` function (loaded via CDN) is available before executing.
     */
    triggerConfetti() {
        if (typeof window.confetti === 'function') {
            try {
                window.confetti({
                    particleCount: 60,
                    spread: 60,
                    origin: { y: 0.6 },
                    colors: ['#7BA67A', '#8BBF82', '#DCE8D7', '#FFFFFF']
                });
            } catch (error) {
                console.error('Error triggering confetti effect:', error);
            }
        } else {
            console.warn('canvas-confetti library is not loaded.');
        }
    }
}
