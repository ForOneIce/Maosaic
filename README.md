<p align="center">
  <img src="src/secret-paw.webp" width="160" alt="毛绒绒的小猫爪轻轻按住一封信">
</p>

<h1 align="center">猫塞克 Maosaic</h1>

<p align="center">
  <strong>小猫守秘密，分享更安心。</strong><br>
  <em>Cute paws. Safe photos.</em>
</p>

猫塞克是一款为手机设计的网页图片打码工具。用一串猫爪印盖住聊天里的昵称，或让长颈鹿伸长脖子，挡住照片里的门牌号。分享前，还可以清理 GPS 位置、拍摄时间和设备信息。

**不用安装，不用注册，照片不上传。** 打码、读取 EXIF 和导出都在浏览器本地完成。首次处理 HEIC 或导出长截图时，浏览器可能需要联网加载本站的解码或压缩模块。

## 31 款会伸缩的贴纸

![贴纸拉伸前后对比：长颈鹿的脖子变长，披萨牵出长丝，雪地里的猫爪印和贪吃蛇的身体节数随选区增加](docs/sticker-stretch.webp)

选中贴纸后，拖动虚线框右下角的手柄。往下拉，长颈鹿的脖子会长出更多斑点；横着拉，披萨两端会牵出芝士丝。想遮住一整行字？让雪地里的小猫多走几步。

<details>
<summary>按分类查看全部 31 款贴纸</summary>

- **萌宠（8）**：长颈鹿、雪地猫印、贪吃蛇、腊肠狗、绒绒肉垫、懒腰猫、小羊群、猫爪爪。
- **美食（6）**：芝士披萨、拉丝棉花糖、吐司面包、雪糕山、拉面碗、冰方块。
- **自然（9）**：流星雨、花瓣雨、樱花雨、枫叶落叶、棉花云、火烧云、小雪花、小草丛、小树枝。
- **趣玩（8）**：毛线球、许愿蜡烛、魔术气球、麻将牌、积木、针织围巾、彩泡泡、彩铅涂鸦。

</details>

## 给照片打个猫塞克

1. **选图**：点首页的「试试示例图」就能体验。也可以从相册选图，或直接拖入、粘贴图片。
2. **遮挡**：选一款贴纸或纯色色块，也可以导入自己的贴纸。在照片上点一下，或直接拖出要遮挡的区域。拖动选框可调整位置，误操作可以撤销、重做。
3. **清理拍摄信息**：默认移除所有可选信息。要保留部分 JPEG 拍摄参数，打开「专业模式」，勾选**要移除**的字段。只想清理拍摄信息，也可以跳过遮挡。
4. **检查并保存**：点「导出」检查预览，再下载图片或在手机上长按保存。原图不会被覆盖。

> **把要隐藏的内容完整框进虚线内。** 猫塞克会用不透明底色覆盖整个选区，再把贴纸和照片合成一张图。自定义贴纸的透明部分会垫白。虚线框外的装饰不保证遮挡，导出前请放大检查边缘、倒影和背景。

## 专业模式：哪些信息会被保留？

- **严格（默认）**：移除所有可选元信息，适合公开分享。
- **分享**：只保留光圈、快门、ISO 等拍摄参数，适合交流摄影设置。
- **基础**：移除位置、作者和其他标识，但可能保留设备型号、序列号和拍摄时间。

仅 JPEG 支持按检测到的字段逐项保留。原图缩略图、厂商私有数据、XMP 和 IPTC 不会写回。没有检测到可列出的 EXIF 字段，不代表原文件没有其他元信息。

## 图片格式与使用限制

- **静态图片**：支持 JPG / JPEG、PNG、WebP、HEIC / HEIF。PNG 和 WebP 导出为清理后的 PNG。GIF、动图和 HEIF 序列请先转成静态图片。
- **iPhone 照片**：HEIC / HEIF 优先使用浏览器原生解码，失败时按需加载 [heic-to](https://github.com/hoppergee/heic-to) 转换成临时 PNG。普通照片导出 JPG，只保留静态画面，不复制附加视频、深度图或拍摄信息。不支持单独的 MOV 文件。
- **聊天长截图**：高度达到宽度 3 倍时，自动按画布宽度显示。用「长图定位」滑条跳转，或点「移动」后拖动画布。默认分块重绘为原尺寸 PNG，可取消导出并继续编辑。内存不足时请分段截图。
- **文件大小**：照片上限 32 MB、5000 万像素，通常单边不超过 16384 像素；竖向长截图最高 32767 像素。自定义贴纸上限 8 MB、600 万像素，每次编辑最多导入 10 张。
- **导出画质**：仅清理元信息且满足条件的 JPEG 会保留原压缩像素流。普通画布重绘、HEIC 兼容转换和保留部分 EXIF 的 JPEG 长图重绘，最多 1600 万像素、单边最多 8192 像素。缩小会在预览中提示。JPEG 质量参数为 0.98，重绘可能改变颜色、压缩效果或 HDR 显示。
- **退出与保存**：编辑时返回会提示确认，但手机强制关闭或后台回收页面时可能无法提醒。猫塞克不持久化草稿，请确认文件已保存到相册或下载目录后再离开。

## 本地开发

建议使用 Node.js 22。在项目根目录执行：

```sh
npm ci
npm run dev
```

打开终端显示的本地地址即可体验。`npm test` 运行回归测试，`npm run build` 进行类型检查并生成 `dist/`，`npm run preview` 预览构建产物。

## 发布到 GitHub Pages

1. 在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 将项目连同 [Pages 工作流](.github/workflows/pages.yml)、`package-lock.json` 和 [LICENSE](LICENSE) 推送到 `main` 分支。无需提交 `dist/` 或 `node_modules/`。
3. 在 Actions 查看部署结果，或手动运行 `Deploy 猫塞克 to GitHub Pages`。工作流通过测试和构建后，仅发布 `dist/`。

项目使用相对资源路径。例如，仓库名为 `maosaic` 时，默认站点地址为 `https://github.com/ForOneIce/-Maosaic`。详见 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 技术调研与选择

- [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 与指针捕获统一处理触摸、触控笔和鼠标。选区使用原图坐标，缩放和响应式布局不会改变导出的保护范围。取消手势时丢弃本次未完成的变更。历史只记录遮挡对象，不为每一步复制整张照片。
- [贴纸目录与分类](src/stickers.ts)统一管理贴纸名称和默认比例。[伸缩图案](src/stretchStickers.ts)根据选区长宽比重新绘制，例如毛线球留在一端，另一端延长毛线；麻将牌和积木可横向排开或竖向堆叠。
- [编辑预览](src/Stage.tsx)和[导出](src/files.ts)复用同一套布局。导出时将保护区边界向外取整，先铺不透明底色，再绘制贴纸，不使用模糊或像素化。普通重绘通过 [Canvas.toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) 输出单层图片。
- 长截图分块复用一张最多 524288 像素的画布，逐块合成遮挡和延伸到相邻块的装饰，再由 [fflate](https://github.com/101arrowz/fflate) 将 RGBA 扫描行写入同一个 PNG 压缩流，只输出 IHDR、IDAT、IEND。构建时在 `dist/image-codecs.txt` 中附带图像编解码库的来源和许可证。
- 对比 [exifr](https://github.com/MikeKovarik/exifr) 的多格式读取能力与 [piexifjs](https://piexifjs.readthedocs.io/en/latest/functions.html) 的 JPEG EXIF 写入能力后，采用受限 TIFF 标签读取和 `piexif.dump` 白名单重建。GPS 坐标、半球、海拔统一处理；不回写原始 EXIF 块、缩略图、厂商私有数据、XMP、IPTC 或尾随数据。JPEG 遍历所有扫描段；方向、色彩或编码不符合无损路径要求时改用重绘。
- [beforeunload 的移动端限制](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event)决定了不能只依靠关闭提示，所以同时使用站内确认、浏览器返回处理和导出预览。照片仅在当前编辑会话中持有，退出时释放对象 URL。

## 素材

猫爪标志和 30 款参数化贴纸以 SVG 绘制。首页猫爪护信插画和贴纸「绒绒肉垫」参考猫爪照片生成，使用本地透明 WebP。标题使用 [ZCOOL KuaiLe](https://fontsource.org/fonts/zcool-kuaile) 字形子集，授权见 `public/OFL.txt`。[示例猫咪照片](https://images.unsplash.com/photo-1573865526739-10659fec78a5) 来自 Unsplash（[许可](https://unsplash.com/license)），原始信息已移除；演示用坐标、时间、相机、作者等均为模拟数据。`scripts/assets.py` 仅供开发时重新生成标题字体和示例照片，依赖 Python、Pillow、fonttools 和 brotli；运行网页和部署时不需要它，也不会向 Unsplash 请求素材。

## 许可协议

除另有说明外，猫塞克 Maosaic 的原创代码、文档和美术素材均采用[知识共享 署名—非商业性使用—相同方式共享 4.0 国际许可协议（CC BY-NC-SA 4.0）](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)。完整法律条款见 [LICENSE](LICENSE)，构建时会一并发布为 `LICENSE.txt`。点击首页底部的「CC BY-NC-SA 4.0」可查看中文说明。

- **署名**：分享时请注明「猫塞克 · ForOneIce」，附上原作和许可协议链接，并说明是否做过修改。
- **非商业性使用**：本协议不授权商业用途。如需商用，请另行取得授权。
- **相同方式共享**：分享改编作品时，请按相同或协议允许的兼容许可发布你的贡献。

第三方依赖、字体和示例照片仍适用各自的许可。用户自己的照片不会仅因使用猫塞克处理而自动适用本协议。
