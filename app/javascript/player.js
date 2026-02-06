/**
 * 音乐播放器 JavaScript 控制器
 * 
 * MVC: Controller Logic (Client-side) - 客户端控制器逻辑
 * 这个脚本处理播放器的所有交互逻辑
 * 相当于 MVC 模式中客户端部分的控制器
 * 
 * 功能：
 * 1. 从 API 加载歌曲列表
 * 2. 播放/暂停控制
 * 3. 切歌功能（上一首/下一首）
 * 4. 更新界面显示
 */
document.addEventListener('DOMContentLoaded', function() {
  // ========== 获取 DOM 元素 ==========
  const audioPlayer = document.getElementById('audioPlayer');
  const playButton = document.getElementById('playBtn');
  const prevButton = document.getElementById('prevBtn');
  const nextButton = document.getElementById('nextBtn');
  const vinylCover = document.getElementById('vinylCover');
  // 使用 let 而不是 const，因为可能需要更新引用（当 div 替换为 img 时）
  let coverImage = document.getElementById('coverImage');
  const playIcon = document.getElementById('playIcon');
  const pauseIcon = document.getElementById('pauseIcon');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const progressCircle = document.getElementById('progressCircle');
  const songTitle = document.getElementById('songTitle');
  const songArtist = document.getElementById('songArtist');
  
  // 如果元素不存在，直接返回（避免错误）
  if (!audioPlayer || !vinylCover) {
    return;
  }
  
  // ========== 状态变量 ==========
  let isPlaying = false;
  let currentRotation = 0;
  let rotationAnimationId = null;
  const circumference = 2 * Math.PI * 150; // 约 942.48
  
  // 歌曲列表和当前索引
  let songs = [];
  let currentSongIndex = 0;
  
  /**
   * 从 API 加载歌曲列表
   * 使用 Fetch API 调用 Rails 后端 API
   */
  async function loadSongs() {
    try {
      // 调用 API 端点
      const response = await fetch('/api/songs');
      const data = await response.json();
      
      // 保存歌曲列表
      songs = data.songs || [];
      
      // 如果有歌曲，加载第一首
      if (songs.length > 0) {
        loadSong(0);
      } else {
        // 没有歌曲时的处理
        songTitle.textContent = '暂无歌曲';
        songArtist.textContent = '--';
      }
    } catch (error) {
      console.error('加载歌曲失败:', error);
      songTitle.textContent = '加载失败';
      songArtist.textContent = '请刷新页面重试';
    }
  }
  
  /**
   * 加载指定索引的歌曲
   * @param {number} index - 歌曲在列表中的索引
   */
  function loadSong(index) {
    if (index < 0 || index >= songs.length) {
      return;
    }
    
    // 更新当前索引
    currentSongIndex = index;
    const song = songs[index];
    
    // 停止当前播放
    if (isPlaying) {
      audioPlayer.pause();
      if (rotationAnimationId) {
        cancelAnimationFrame(rotationAnimationId);
        rotationAnimationId = null;
      }
      isPlaying = false;
    }
    
    // 更新音频源
    audioPlayer.src = song.audio_url;
    
    // 更新封面图片
    // 如果 coverImage 是 img 元素，直接设置 src
    // 如果是 div（空状态），创建新的 img 元素替换
    let coverImageElement = coverImage;
    if (coverImage.tagName === 'IMG') {
      coverImage.src = song.cover_image;
      coverImage.alt = song.title;
    } else {
      // 创建新的 img 元素替换 div
      const newImg = document.createElement('img');
      newImg.id = 'coverImage';
      newImg.src = song.cover_image;
      newImg.alt = song.title;
      newImg.className = 'w-full h-full object-cover rounded-full select-none pointer-events-none transition-all duration-300';
      coverImage.parentNode.replaceChild(newImg, coverImage);
      // 更新引用
      coverImageElement = document.getElementById('coverImage');
    }
    
    // 更新歌曲信息
    songTitle.textContent = song.title;
    songArtist.textContent = song.artist;
    
    // 重置进度条
    if (progressCircle) {
      progressCircle.style.strokeDashoffset = circumference;
    }
    
    // 重置旋转角度
    currentRotation = 0;
    vinylCover.style.transform = `translate(-50%, -50%) rotate(0deg)`;
    
    // 显示遮罩层
    if (coverImageElement) coverImageElement.classList.add('blur-sm');
    if (pauseOverlay) pauseOverlay.style.opacity = '1';
    if (playIcon) playIcon.classList.remove('hidden');
    if (pauseIcon) pauseIcon.classList.add('hidden');
    
    // 更新 coverImage 引用（如果被替换了）
    if (coverImageElement && coverImageElement.id === 'coverImage') {
      coverImage = coverImageElement;
    }
    
    // 加载音频元数据
    audioPlayer.load();
  }
  
  /**
   * 切换到上一首歌曲
   */
  function playPrevious() {
    if (songs.length === 0) return;
    
    // 计算上一首的索引（循环播放）
    let prevIndex = currentSongIndex - 1;
    if (prevIndex < 0) {
      prevIndex = songs.length - 1; // 如果是第一首，跳到最后一首
    }
    
    loadSong(prevIndex);
  }
  
  /**
   * 切换到下一首歌曲
   */
  function playNext() {
    if (songs.length === 0) return;
    
    // 计算下一首的索引（循环播放）
    let nextIndex = currentSongIndex + 1;
    if (nextIndex >= songs.length) {
      nextIndex = 0; // 如果是最后一首，跳到第一首
    }
    
    loadSong(nextIndex);
  }
  
  /**
   * 更新进度环的显示
   */
  function updateProgress() {
    if (audioPlayer.duration) {
      const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
      const offset = circumference - (progress / 100) * circumference;
      if (progressCircle) {
        progressCircle.style.strokeDashoffset = offset;
      }
    }
  }
  
  /**
   * 旋转唱片封面
   */
  function rotateVinyl() {
    if (isPlaying) {
      currentRotation += 0.3;
      vinylCover.style.transform = `translate(-50%, -50%) rotate(${currentRotation}deg)`;
      rotationAnimationId = requestAnimationFrame(rotateVinyl);
    }
  }
  
  /**
   * 切换播放/暂停状态
   */
  function togglePlay() {
    if (songs.length === 0) {
      console.log('没有可播放的歌曲');
      return;
    }
    
    if (isPlaying) {
      // 暂停播放
      if (rotationAnimationId) {
        cancelAnimationFrame(rotationAnimationId);
        rotationAnimationId = null;
      }
      isPlaying = false;
      audioPlayer.pause();
      vinylCover.setAttribute('data-playing', 'false');
      if (playIcon) playIcon.classList.remove('hidden');
      if (pauseIcon) pauseIcon.classList.add('hidden');
      if (coverImage) coverImage.classList.add('blur-sm');
      if (pauseOverlay) pauseOverlay.style.opacity = '1';
      
    } else {
      // 开始播放
      audioPlayer.play().catch(function(error) {
        console.error('播放失败:', error);
      });
      isPlaying = true;
      vinylCover.setAttribute('data-playing', 'true');
      if (playIcon) playIcon.classList.add('hidden');
      if (pauseIcon) pauseIcon.classList.remove('hidden');
      if (coverImage) coverImage.classList.remove('blur-sm');
      if (pauseOverlay) pauseOverlay.style.opacity = '0';
      rotateVinyl();
    }
  }
  
  // ========== 事件监听器 ==========
  
  if (playButton) {
    playButton.addEventListener('click', togglePlay);
  }
  
  if (vinylCover) {
    vinylCover.addEventListener('click', togglePlay);
  }
  
  if (prevButton) {
    prevButton.addEventListener('click', playPrevious);
  }
  
  if (nextButton) {
    nextButton.addEventListener('click', playNext);
  }
  
  audioPlayer.addEventListener('timeupdate', updateProgress);
  
  // 音频播放结束，自动播放下一首
  audioPlayer.addEventListener('ended', function() {
    isPlaying = false;
    if (rotationAnimationId) {
      cancelAnimationFrame(rotationAnimationId);
      rotationAnimationId = null;
    }
    vinylCover.setAttribute('data-playing', 'false');
    if (playIcon) playIcon.classList.remove('hidden');
    if (pauseIcon) pauseIcon.classList.add('hidden');
    if (coverImage) coverImage.classList.add('blur-sm');
    if (pauseOverlay) pauseOverlay.style.opacity = '1';
    if (progressCircle) {
      progressCircle.style.strokeDashoffset = circumference;
    }
    
    // 自动播放下一首
    playNext();
    // 延迟一下再播放，让界面更新完成
    setTimeout(function() {
      togglePlay();
    }, 300);
  });
  
  audioPlayer.addEventListener('loadedmetadata', function() {
    updateProgress();
  });
  
  // ========== 初始化 ==========
  // 页面加载时，确保遮罩层和模糊效果是显示的（如果是 img 元素）
  if (coverImage && coverImage.tagName === 'IMG') {
    coverImage.classList.add('blur-sm');
  }
  if (pauseOverlay) pauseOverlay.style.opacity = '1';
  
  // ========== 分享功能 ==========
  const shareButton = document.getElementById('shareBtn');
  const shareSection = document.getElementById('shareSection');
  const shareLinkInput = document.getElementById('shareLinkInput');
  const copyButton = document.getElementById('copyBtn');

  /**
   * 生成分享链接
   * 调用后端API创建临时分享令牌
   */
  async function generateShareLink() {
    // 获取当前播放的歌曲ID
    const currentSong = songs[currentSongIndex];
    if (!currentSong) {
      alert('请先选择一首歌曲');
      return;
    }

    // 显示加载状态
    if (shareButton) {
      shareButton.disabled = true;
      shareButton.innerHTML = '<svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>';
    }

    try {
      // 调用API生成分享链接
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': document.querySelector('[name="csrf-token"]')?.content || ''
        },
        body: JSON.stringify({ song_id: currentSong.id })
      });

      const data = await response.json();

      if (response.ok) {
        // 显示分享链接
        if (shareLinkInput) shareLinkInput.value = data.share_url;
        if (shareSection) {
          shareSection.classList.remove('hidden');
          shareSection.classList.add('flex');
        }
      } else {
        alert('生成分享链接失败: ' + (data.error || '未知错误'));
      }
    } catch (error) {
      console.error('分享失败:', error);
      alert('分享失败，请重试');
    } finally {
      // 恢复按钮状态
      if (shareButton) {
        shareButton.disabled = false;
        shareButton.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/></svg>';
      }
    }
  }

  /**
   * 复制分享链接到剪贴板
   */
  async function copyShareLink() {
    if (!shareLinkInput || !shareLinkInput.value) return;

    try {
      await navigator.clipboard.writeText(shareLinkInput.value);
      const originalText = copyButton.textContent;
      copyButton.textContent = '已复制!';
      copyButton.classList.add('bg-green-600');
      copyButton.classList.remove('bg-gray-800');

      setTimeout(() => {
        copyButton.textContent = originalText;
        copyButton.classList.remove('bg-green-600');
        copyButton.classList.add('bg-gray-800');
      }, 2000);
    } catch (err) {
      // 降级方案：选中文本
      shareLinkInput.select();
      document.execCommand('copy');
      alert('链接已复制到剪贴板');
    }
  }

  // 分享按钮事件监听
  if (shareButton) {
    shareButton.addEventListener('click', generateShareLink);
  }

  if (copyButton) {
    copyButton.addEventListener('click', copyShareLink);
  }

  // 加载歌曲列表
  loadSongs();
});
