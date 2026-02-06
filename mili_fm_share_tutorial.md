# 🎵 MiliFM 音乐分享功能实现教程

## 一、什么是分享功能？

想象一下，你在听音乐时发现了一首超好听的歌，想分享给朋友。分享功能就是：

1. 你点击"分享"按钮
2. 系统生成一个链接（比如 `http://mili.fm/player/share?id=1` ）
3. 你把链接发给朋友
4. 朋友打开链接，就能听到这首歌

就像发一个"音乐快递"给朋友一样简单！

---

## 二、需要准备什么？

### 📦 组件清单

| 组件 | 作用 | 类比 |
|------|------|------|
| 数据库表 | 存储分享记录 | 快递单号本 |
| 控制器 | 处理逻辑 | 快递员 |
| 视图 | 展示页面 | 快递包裹外观 |
| API接口 | 提供数据 | 电话查询系统 |
| 前端JS | 交互逻辑 | 遥控器 |

---

## 三、一步步实现

### 步骤 1：创建数据库表（存分享记录）

创建文件 `db/migrate/20250206120000_create_share_tokens.rb`：

```ruby
class CreateShareTokens < ActiveRecord::Migration[7.2]
  def change
    create_table :share_tokens do |t|
      t.string :token        # 分享链接的随机ID（如 "aB3x9K"）
      t.integer :song_id     # 对应哪首歌
      t.datetime :expires_at # 过期时间

      t.timestamps
    end
  end
end
```

💡 **解释**：
- `token`：分享链接的"门牌号"，比如 `?id=aB3x9K`
- `song_id`：这首歌在数据库里的编号
- `expires_at`：链接什么时候失效（比如24小时后）

执行迁移：
```bash
bin/rails db:migrate
```

---

### 步骤 2：创建模型（处理业务逻辑）

创建文件 `app/models/share_token.rb`：

```ruby
class ShareToken < ApplicationRecord
  # 链接有效期：1天
  EXPIRES_IN = 1.day

  # 生成随机token（就像快递单号）
  def self.generate_unique_token
    loop do
      # 生成6位随机字母数字组合
      token = SecureRandom.alphanumeric(6)
      # 确保不重复
      break token unless exists?(token: token)
    end
  end

  # 创建新的分享记录
  def self.create_for_song(song_id)
    create!(
      token: generate_unique_token,
      song_id: song_id,
      expires_at: Time.current + EXPIRES_IN
    )
  end

  # 查找有效的token
  def self.find_valid(token)
    find_by(token: token, expires_at: Time.current..)
  end
end
```

💡 **解释**：
- `generate_unique_token`：随机生成6位字符，保证唯一
- `create_for_song`：为某首歌创建分享链接
- `find_valid`：检查token是否过期

---

### 步骤 3：添加路由（告诉Rails路径）

编辑 `config/routes.rb`：

```ruby
Rails.application.routes.draw do
  # 首页
  root "player#milifm"

  # 分享页面（朋友打开的链接）
  get "player/share", to: "player#share"

  # API接口
  get "api/songs", to: "player#songs"                    # 获取歌曲列表
  get "api/songs/:id/audio", to: "player#song_audio"     # 获取音频URL
  get "api/songs/:id/info", to: "player#song_info"       # 获取歌曲信息
  post "api/share", to: "player#create_share"            # 创建分享
end
```

---

### 步骤 4：控制器（处理请求）

编辑 `app/controllers/player_controller.rb`：

```ruby
class PlayerController < ApplicationController
  # ========== 1. 首页 ==========
  def milifm
    # 不需要特殊处理，渲染视图即可
  end

  # ========== 2. 分享页面 ==========
  def share
    if params[:id].present? && params[:id] =~ /^\d+$/
      # 从链接中提取歌曲ID
      @song_id = params[:id]
      @valid_id = true
    else
      @valid_id = false
    end
  end

  # ========== 3. 创建分享链接（API） ==========
  def create_share
    song_id = params[:song_id]

    if song_id.blank?
      render json: { error: "缺少歌曲ID" }, status: :bad_request
      return
    end

    # 直接生成简单链接：/player/share?id=歌曲ID
    share_url = player_share_url(id: song_id)

    render json: {
      song_id: song_id.to_i,
      share_url: share_url
    }
  end

  # ========== 4. 获取音频URL（API） ==========
  def song_audio
    # 模拟数据，实际应从数据库或第三方API获取
    audio_urls = [
      "https://example.com/audio/1.mp3",
      "https://example.com/audio/2.mp3"
    ]

    song_id = params[:id].to_i

    render json: {
      id: song_id,
      audio_url: audio_urls[song_id % audio_urls.length],
      quality: "128kbps"
    }
  end

  # ========== 5. 获取歌曲信息（API） ==========
  def song_info
    # 模拟歌曲库
    songs = [
      { title: "晴天", artist: "周杰伦", cover: "https://example.com/cover1.jpg" },
      { title: "七里香", artist: "周杰伦", cover: "https://example.com/cover2.jpg" },
      { title: "告白气球", artist: "周杰伦", cover: "https://example.com/cover3.jpg" }
    ]

    song_id = params[:id].to_i
    song = songs[(song_id - 1) % songs.length]

    # 模拟网络延迟
    sleep(rand(0.3..0.8))

    render json: {
      id: song_id,
      title: song[:title],
      artist: song[:artist],
      cover_image: song[:cover]
    }
  end
end
```

---

### 步骤 5：分享页面视图

创建/编辑 `app/views/player/share.html.erb`：

```erb
<% if @valid_id %>
  <!-- 正常分享页面 -->
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50"
       data-controller="share-loader"
       data-share-loader-song-id-value="<%= @song_id %>">

    <!-- 唱片播放器组件（复用首页的） -->
    <%= render 'player/vinyl_player',
        cover_image: "",
        song_title: "",
        show_play_button: true,
        include_audio: true
    %>

    <!-- 歌曲信息区域 -->
    <div class="text-center mt-8">
      <!-- 加载中 -->
      <div data-share-loader-target="loadingIndicator">
        <svg class="animate-spin h-8 w-8 mx-auto text-gray-400" ...>
          <!-- 转圈图标 -->
        </svg>
        <p class="text-gray-500 mt-2">正在加载歌曲...</p>
      </div>

      <!-- 歌曲信息（初始隐藏） -->
      <div data-share-loader-target="songInfo" class="hidden">
        <h2 data-share-loader-target="songTitle" class="text-2xl font-bold">--</h2>
        <p data-share-loader-target="songArtist" class="text-gray-500">--</p>
      </div>
    </div>

    <!-- 品牌标识 -->
    <div class="mt-8 text-center">
      <p class="text-sm text-gray-400">来自 MiliFM 的音乐分享</p>
      <a href="/" class="text-green-500 hover:text-green-600">打开完整播放器 →</a>
    </div>
  </div>

<% else %>
  <!-- 链接无效 -->
  <div class="min-h-screen flex flex-col items-center justify-center">
    <h2 class="text-2xl font-bold text-gray-800">链接格式错误</h2>
    <p class="text-gray-500">歌曲ID必须是数字</p>
    <a href="/" class="mt-4 px-6 py-2 bg-green-500 text-white rounded-full">
      返回首页
    </a>
  </div>
<% end %>
```

---

### 步骤 6：前端JavaScript控制器

创建文件 `app/javascript/controllers/share_loader_controller.js`：

```javascript
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  // 定义要操作的元素
  static targets = [
    "loadingIndicator",
    "songInfo",
    "songTitle",
    "songArtist",
    "errorMessage"
  ]

  // 定义传入的参数
  static values = {
    songId: String
  }

  // 初始化
  connect() {
    console.log("🎵 分享页面已加载，歌曲ID：", this.songIdValue)
    this.loadSongData()
    this.bindPlayerEvents()
  }

  // ========== 加载数据 ==========
  async loadSongData() {
    // 同时调用两个API（并行加载更快）
    const [audioResult, infoResult] = await Promise.all([
      this.loadAudioUrl(),
      this.loadSongInfo()
    ])

    if (infoResult.success) {
      this.showSongInfo(infoResult.data)
    } else {
      this.showError()
    }
  }

  // 获取音频URL
  async loadAudioUrl() {
    try {
      const response = await fetch(`/api/songs/${this.songIdValue}/audio`)
      const data = await response.json()

      // 设置音频源
      const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')
      if (audio) audio.src = data.audio_url

      return { success: true }
    } catch (error) {
      console.error("加载音频失败：", error)
      return { success: false }
    }
  }

  // 获取歌曲信息
  async loadSongInfo() {
    try {
      const response = await fetch(`/api/songs/${this.songIdValue}/info`)
      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      console.error("加载歌曲信息失败：", error)
      return { success: false }
    }
  }

  // 显示歌曲信息
  showSongInfo(data) {
    // 更新文字
    this.songTitleTarget.textContent = data.title
    this.songArtistTarget.textContent = data.artist

    // 更新封面图片
    const coverImage = this.element.querySelector('[data-vinyl-player-target="coverImage"]')
    if (coverImage && data.cover_image) {
      // 如果是div占位图，替换成img
      if (coverImage.tagName === 'DIV') {
        const newImg = document.createElement('img')
        newImg.src = data.cover_image
        newImg.className = 'vinyl-cover-image'
        newImg.setAttribute('data-vinyl-player-target', 'coverImage')
        coverImage.parentNode.replaceChild(newImg, coverImage)
      } else {
        coverImage.src = data.cover_image
      }
    }

    // 隐藏加载，显示信息
    this.loadingIndicatorTarget.classList.add('hidden')
    this.songInfoTarget.classList.remove('hidden')
  }

  // ========== 播放控制 ==========
  bindPlayerEvents() {
    // 点击封面播放/暂停
    const vinylCover = this.element.querySelector('.vinyl-cover-wrapper')
    if (vinylCover) {
      vinylCover.addEventListener('click', () => this.togglePlay())
    }
  }

  togglePlay() {
    const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')
    if (!audio) return

    if (audio.paused) {
      audio.play()
      this.startRotation()
    } else {
      audio.pause()
      this.stopRotation()
    }
  }

  // 唱片旋转动画
  startRotation() {
    const cover = this.element.querySelector('.vinyl-cover-wrapper')
    if (!cover) return

    let rotation = 0
    this.rotateInterval = setInterval(() => {
      rotation += 1
      cover.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`
    }, 20)
  }

  stopRotation() {
    if (this.rotateInterval) {
      clearInterval(this.rotateInterval)
    }
  }
}
```

---

### 步骤 7：首页添加分享按钮

编辑 `app/views/player/milifm.html.erb`，在合适位置添加：

```erb
<!-- 分享按钮 -->
<button id="shareBtn"
        class="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center"
        onclick="generateShareLink()">
  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0
          2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684
          3 3 0 00-5.368-2.684z"/>
  </svg>
</button>

<!-- 分享链接显示区域（默认隐藏） -->
<div id="shareSection" class="hidden flex-col items-center gap-2">
  <div class="flex items-center gap-2">
    <input type="text" id="shareLinkInput" readonly
           class="px-3 py-2 border rounded-lg bg-gray-50 text-sm">
    <button onclick="copyShareLink()"
            class="px-3 py-2 bg-gray-800 text-white rounded-lg text-sm">
      复制
    </button>
  </div>
  <p class="text-xs text-gray-500">链接有效期1天</p>
</div>

<script>
// 生成分享链接
async function generateShareLink() {
  const currentSongId = document.getElementById('songTitle').dataset.songId || 1

  try {
    const response = await fetch('/api/share', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': document.querySelector('[name="csrf-token"]').content
      },
      body: JSON.stringify({ song_id: currentSongId })
    })

    const data = await response.json()

    // 显示链接
    document.getElementById('shareLinkInput').value = data.share_url
    document.getElementById('shareSection').classList.remove('hidden')
    document.getElementById('shareSection').classList.add('flex')
  } catch (error) {
    alert('生成分享链接失败，请重试')
  }
}

// 复制链接到剪贴板
function copyShareLink() {
  const input = document.getElementById('shareLinkInput')
  input.select()
  document.execCommand('copy')

  const btn = event.target
  btn.textContent = '已复制!'
  setTimeout(() => btn.textContent = '复制', 2000)
}
</script>
```

---

## 四、测试步骤

### 1. 启动服务器
```bash
bin/rails server
```

### 2. 打开首页
访问 `http://localhost:3000`

### 3. 测试分享功能
- 播放一首歌曲
- 点击分享按钮
- 复制生成的链接

### 4. 测试分享页面
在浏览器中打开分享的链接，应该能看到：
1. 唱片占位图
2. "正在加载歌曲..."文字
3. 加载完成后显示封面和歌曲信息
4. 点击封面可以播放/暂停

---

## 五、常见问题解决

### Q1：分享页面显示"链接格式错误"
**原因**：URL中的ID不是纯数字  
**解决**：检查链接是否为 `/player/share?id=1` 格式

### Q2：歌曲信息加载不出来
**解决步骤**：
1. 打开浏览器开发者工具（F12）
2. 查看 Console 是否有报错
3. 检查 Network 标签，看 API 请求是否成功

### Q3：点击封面无法播放
**检查**：
1. 音频URL是否正确
2. 浏览器是否允许自动播放（Chrome需要用户交互后才能播放）

### Q4：生成的链接太长太丑
**优化**：使用随机token代替直接暴露ID

```ruby
# 在 ShareToken 模型中
def self.create_for_song(song_id)
  token = generate_unique_token  # 如 "aB3x9K"
  create!(token: token, song_id: song_id, ...)
  # 链接变成 /player/share?id=aB3x9K
end
```

---

## 六、给女生的贴心提示

### 💅 美化建议
1. **加载动画**：可以用旋转的音符图标代替简单的转圈
2. **分享卡片**：生成带封面图的美观分享卡片
3. **过期提示**：链接过期时显示温馨的提示页面

### 🔒 安全建议
1. **Token机制**：不要用连续数字，用随机字符防止被爬取
2. **Rate Limiting**：限制单个IP的分享频率
3. **过期时间**：分享链接24小时后自动失效

### 📱 适配建议
1. **微信分享**：适配微信内置浏览器
2. **小程序**：可以做成微信小程序卡片
3. **二维码**：生成二维码方便手机扫描

---

## 七、总结

分享功能的核心就是：
1. **生成链接** → 把歌曲ID编码到URL里
2. **存储记录** → 数据库记住谁分享了什么歌
3. **解析链接** → 朋友打开链接时，从URL中提取歌曲ID
4. **展示播放** → 调用API获取歌曲信息，展示并播放

就像寄快递一样：**填快递单**（生成链接）→ **快递站记录**（存数据库）→ **收件人查收**（打开链接）→ **签收包裹**（播放歌曲）。
