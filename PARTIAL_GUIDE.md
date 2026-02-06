# Rails Partial（局部视图）使用指南

## 📚 什么是 Partial？

Partial（局部视图）是 Rails 中用于代码复用和模块化的机制。它允许你将重复的 HTML 代码抽离到单独的文件中，然后在多个视图中复用。

## 🎯 为什么使用 Partial？

1. **DRY 原则**：Don't Repeat Yourself（不要重复自己）
2. **代码复用**：同一个组件可以在多个页面使用
3. **易于维护**：修改一处，所有使用的地方都会更新
4. **关注点分离**：将复杂的视图拆分成小的、可管理的部分

## 📁 文件命名约定

- Partial 文件名必须以 **下划线（_）** 开头
- 例如：`_vinyl_player.html.erb`
- 渲染时不需要下划线和扩展名：`render 'player/vinyl_player'`

## 🔧 当前项目结构

```
app/views/player/
├── milifm.html.erb          # 主视图文件
└── _vinyl_player.html.erb   # Partial（局部视图）
```

## 💡 使用方法

### 1. 创建 Partial

创建文件：`app/views/player/_vinyl_player.html.erb`

```erb
<!-- 这是 partial 文件，文件名以 _ 开头 -->
<div class="vinyl-container">
  <img src="<%= cover_image %>" alt="<%= song_title %>">
</div>
```

### 2. 在主视图中使用 Partial

在 `milifm.html.erb` 中：

```erb
<!-- 使用 render 方法加载 partial -->
<%= render 'player/vinyl_player', 
    cover_image: @cover_image, 
    song_title: @song_title 
%>
```

### 3. 传递变量给 Partial

**方式一：传递局部变量（推荐）**

```erb
<%= render 'player/vinyl_player', 
    cover_image: @cover_image,    # 局部变量 cover_image
    song_title: @song_title        # 局部变量 song_title
%>
```

在 partial 中使用：
```erb
<img src="<%= cover_image %>">  <!-- 使用局部变量，不是 @cover_image -->
```

**方式二：传递对象**

```erb
<%= render 'player/vinyl_player', song: @song %>
```

在 partial 中使用：
```erb
<img src="<%= song.cover_image %>">
<h2><%= song.title %></h2>
```

## 📝 当前实现示例

### Partial 文件：`_vinyl_player.html.erb`

```erb
<!-- 唱片播放器组件 -->
<div class="relative w-[320px] h-[320px]">
  <!-- SVG 进度环 -->
  <svg>...</svg>
  
  <!-- 唱片封面 -->
  <div id="vinylCover">
    <img src="<%= cover_image %>" alt="<%= song_title %>">
    <div id="pauseOverlay">...</div>
  </div>
</div>
```

### 主视图文件：`milifm.html.erb`

```erb
<div class="player-container">
  <!-- 使用 render 加载 partial -->
  <%= render 'player/vinyl_player', 
      cover_image: @cover_image, 
      song_title: @song_title 
  %>
  
  <!-- 其他内容 -->
  <div class="controls">...</div>
</div>
```

## 🎨 JavaScript 代码组织

### Rails 最佳实践：将 JavaScript 抽离到独立文件

**文件结构：**
```
app/javascript/
└── player.js          # 播放器 JavaScript 控制器
```

**在视图中引入：**
```erb
<script type="module">
  import "player";
</script>
```

**在 importmap 中注册：**
```ruby
# config/importmap.rb
pin "player", to: "player.js"
```

## ✅ 优势总结

### 使用 Partial 前：
- ❌ 代码重复，难以维护
- ❌ 修改需要更新多个地方
- ❌ 视图文件过长，难以阅读

### 使用 Partial 后：
- ✅ 代码复用，易于维护
- ✅ 修改一处，全局生效
- ✅ 视图文件简洁，结构清晰
- ✅ 符合 Rails 最佳实践

## 🔍 常见用法

### 1. 渲染多个 Partial

```erb
<% @songs.each do |song| %>
  <%= render 'player/vinyl_player', 
      cover_image: song.cover_image, 
      song_title: song.title 
  %>
<% end %>
```

### 2. 条件渲染

```erb
<% if @show_player %>
  <%= render 'player/vinyl_player', 
      cover_image: @cover_image, 
      song_title: @song_title 
  %>
<% end %>
```

### 3. 传递局部变量

```erb
<%= render 'player/vinyl_player', 
    cover_image: @cover_image, 
    song_title: @song_title,
    size: 'large'  # 额外的局部变量
%>
```

## 📖 相关资源

- [Rails Guides - Partials](https://guides.rubyonrails.org/layouts_and_rendering.html#using-partials)
- [Rails 视图最佳实践](https://guides.rubyonrails.org/layouts_and_rendering.html)

---

**现在你的代码符合 Rails 的编程规范了！** 🎉

