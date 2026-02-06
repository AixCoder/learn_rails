// app/javascript/controllers/vinyl_player_controller.js
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
    static targets = [
        "vinylCover",
        "coverImage",
        "pauseOverlay",
        "progressCircle",
        "progressSlider",
        "audio",
        "playButton"
    ]

    // 常量
    CIRCUMFERENCE = 942.48;
    duration = 180000; // 默认3分钟（毫秒），会从音频元数据更新

    // 状态变量
    isPlaying = false;
    currentRotation = 0;
    currentProgress = 0;
    startTime = null;

    // 动画ID
    rotationAnimationId = null;
    progressAnimationId = null;

    connect() {
        console.log("🎵 Vinyl Player 控制器已连接");

        // 从视图获取初始状态
        if (this.hasVinylCoverTarget) {
            this.isPlaying = this.vinylCoverTarget.dataset.playing === 'true';

            // 获取初始旋转角度
            const transformStyle = this.vinylCoverTarget.style.transform;
            const match = transformStyle.match(/rotate\(([-\d.]+)deg\)/);
            this.currentRotation = match ? parseFloat(match[1]) : 0;
        }

        // 获取初始进度
        if (this.hasProgressSliderTarget) {
            this.currentProgress = parseFloat(this.progressSliderTarget.value) || 0;
        }

        // 设置初始进度
        this.updateProgress(this.currentProgress);

        // 更新视觉状态
        this.updateVisualState();

        // 如果初始是播放状态，开始动画
        if (this.isPlaying) {
            this.startRotation();
            this.startProgress();
        }

        // 绑定音频事件
        this.bindAudioEvents();
    }

    bindAudioEvents() {
        if (!this.hasAudioTarget) return;

        this.audioTarget.addEventListener('loadedmetadata', () => {
            this.duration = this.audioTarget.duration * 1000;
        });

        this.audioTarget.addEventListener('ended', () => {
            this.pause();
            this.currentProgress = 0;
            this.updateProgress(0);
        });
    }

    disconnect() {
        console.log("🧹 Vinyl Player 控制器已断开连接");
        this.cleanup();
    }

    togglePlay(event) {
        if (event) event.stopPropagation();

        console.log("🎯 点击了唱片封面");

        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    async play() {
        console.log("▶️ 开始播放");

        // 播放音频
        if (this.hasAudioTarget) {
            try {
                await this.audioTarget.play();
            } catch (error) {
                console.error("音频播放失败:", error);
                return;
            }
        }

        this.isPlaying = true;
        this.vinylCoverTarget.dataset.playing = 'true';

        // 更新视觉状态
        this.updateVisualState();

        // 开始动画（从当前状态继续）
        this.startRotation();
        this.startProgress();

        // 更新播放按钮文本（如果有的话）
        this.updatePlayButton();
    }

    pause() {
        console.log("⏸️ 暂停播放");

        // 暂停音频
        if (this.hasAudioTarget) {
            this.audioTarget.pause();
        }

        this.isPlaying = false;
        this.vinylCoverTarget.dataset.playing = 'false';

        // 更新视觉状态
        this.updateVisualState();

        // 停止动画
        this.stopRotation();
        this.stopProgress();

        // 更新播放按钮文本
        this.updatePlayButton();
    }

    // 旋转动画（独立于进度）
    startRotation() {
        const rotate = () => {
            if (!this.isPlaying) return;

            // 继续从当前角度旋转
            this.currentRotation += 0.3;

            if (this.hasVinylCoverTarget) {
                this.vinylCoverTarget.style.transform =
                    `translate(-50%, -50%) rotate(${this.currentRotation}deg)`;
            }

            this.rotationAnimationId = requestAnimationFrame(rotate);
        };

        this.rotationAnimationId = requestAnimationFrame(rotate);
    }

    stopRotation() {
        if (this.rotationAnimationId) {
            cancelAnimationFrame(this.rotationAnimationId);
            this.rotationAnimationId = null;
        }
    }

    // 进度动画（基于时间）
    startProgress() {
        // 计算开始时间（考虑当前进度）
        const elapsed = (this.currentProgress / 100) * this.duration;
        this.startTime = Date.now() - elapsed;

        const update = () => {
            if (!this.isPlaying) return;

            // 计算经过的时间和进度
            const elapsed = Date.now() - this.startTime;
            this.currentProgress = Math.min((elapsed / this.duration) * 100, 100);

            // 更新进度环和滑块
            this.updateProgress(this.currentProgress);

            // 更新时间显示
            this.updateTimeDisplay(elapsed);

            // 检查是否播放完成
            if (this.currentProgress >= 100) {
                console.log("🎉 播放完成");
                this.pause();
                this.currentProgress = 0;
                this.updateProgress(0);
            } else {
                this.progressAnimationId = requestAnimationFrame(update);
            }
        };

        this.progressAnimationId = requestAnimationFrame(update);
    }

    stopProgress() {
        if (this.progressAnimationId) {
            cancelAnimationFrame(this.progressAnimationId);
            this.progressAnimationId = null;
        }
    }

    // 更新进度显示
    updateProgress(percentage) {
        const offset = this.CIRCUMFERENCE * (1 - percentage / 100);

        if (this.hasProgressCircleTarget) {
            this.progressCircleTarget.style.strokeDashoffset = offset;
        }

        if (this.hasProgressSliderTarget) {
            this.progressSliderTarget.value = percentage;
        }
    }

    // 跳转到指定进度
    seekTo(event) {
        let percentage;

        if (event.type === 'input') {
            percentage = parseFloat(event.target.value);
        } else {
            percentage = event;
        }

        this.currentProgress = Math.max(0, Math.min(percentage, 100));

        // 如果正在播放，调整开始时间
        if (this.isPlaying && this.startTime) {
            const elapsed = (percentage / 100) * this.duration;
            this.startTime = Date.now() - elapsed;
        }

        this.updateProgress(this.currentProgress);
    }

    // 快进10秒
    fastForward() {
        const seconds = 10;
        const percentPerSecond = 100 / (this.duration / 1000);
        const percentToAdd = seconds * percentPerSecond;
        this.seekTo(this.currentProgress + percentToAdd);
    }

    // 快退10秒
    fastBackward() {
        const seconds = 10;
        const percentPerSecond = 100 / (this.duration / 1000);
        const percentToSubtract = seconds * percentPerSecond;
        this.seekTo(this.currentProgress - percentToSubtract);
    }

    // 更新视觉状态
    updateVisualState() {
        // 控制遮罩层显示/隐藏
        // 暂停时显示遮罩层（毛玻璃效果 + 播放按钮）
        // 播放时隐藏遮罩层
        if (this.hasPauseOverlayTarget) {
            if (this.isPlaying) {
                // 播放时隐藏遮罩层
                this.pauseOverlayTarget.classList.remove('visible');
            } else {
                // 暂停时显示遮罩层
                this.pauseOverlayTarget.classList.add('visible');
            }
        }
    }

    // 更新时间显示
    updateTimeDisplay(elapsedMs) {
        const currentTimeEl = this.element.querySelector('[id$="-current-time"]');
        const durationEl = this.element.querySelector('[id$="-duration"]');

        if (currentTimeEl) {
            const seconds = Math.floor(elapsedMs / 1000);
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            currentTimeEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        }

        if (durationEl) {
            const totalSeconds = Math.floor(this.duration / 1000);
            const mins = Math.floor(totalSeconds / 60);
            const secs = totalSeconds % 60;
            durationEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        }
    }

    // 更新播放按钮文本
    updatePlayButton() {
        const playButton = this.element.querySelector('[id$="-play-text"]');
        if (playButton) {
            playButton.textContent = this.isPlaying ? '暂停' : '播放';
        }
    }

    // 清理
    cleanup() {
        this.stopRotation();
        this.stopProgress();
    }
}