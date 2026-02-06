//负责处理米粒电台首页的所有交互

import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
    // 定义目标元素
    static targets = [
        "vinylCover",    // 唱片封面
        "audioPlayer",   // 音频播放器
        "currentSong",   // 当前歌曲信息显示
        "playButton"     // 播放按钮
    ]

    // 旋转动画ID
    rotationAnimationId = null;
    currentRotation = 0;

    disconnect() {
        console.log(" Songs 控制器已断开连接");
        this.stopRotation();
    }

    // 连接时初始化
    connect() {
        console.log("🎵 Songs 控制器已连接");

        // 初始化音频播放器
        this.audioPlayer = this.audioPlayerTarget;

        this.isPlaying = false

        // 当前播放的歌曲信息
        this.currentSong = {
            title: "",
            coverImage: "",
            audioUrl: "http://mp3",
            isPlaying: false
        };
    }


    playSong(event) {
        console.log("唱片封面点击了", event)
        //防止事件冒泡
        event.stopPropagation()
        this.togglePlay()
    }

    togglePlay() {
        if (this.isPlaying){
            this.pause()
        }else {
            this.play()
        }
    }

    play() {
        console.log("开始要播放▶️歌曲");

        if (!this.audioPlayer.src) {
            this.audioPlayer.src = "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=CD1BAA018EFD92EBDAC0A4130E05959F29A23BDACFB42C7E74A24C01A37F0791F8884B2F229BF78CD95E65D2D1D7E34AACC0ECA53C276032__v21ea05d07&uin=&fromtag=123032"
        }

        this.audioPlayer.play()
            .then(() => {
                console.log("播放成功")
                this.isPlaying = true
                this.startRotation()
            })
            .catch( error => {
                console.error("播放失败:", error)
                alert("检查音频文件地址")
            })
    }

    pause() {
        console.log("⏸暂停")
        this.audioPlayer.pause();
        this.isPlaying = false
        this.stopRotation()
    }

    // 旋转动画 - 与 vinyl-player 控制器保持一致
    startRotation() {
        const rotate = () => {
            if (!this.isPlaying) return;

            // 继续从当前角度旋转（与 vinyl-player 相同的速度：0.3度/帧）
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
}
