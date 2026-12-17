# 猫塞克

手机优先的静态图片遮挡工具。选图、读取 EXIF、编辑、合成、导出都在浏览器本地完成，不需要账户、后端或云存储。首次处理 HEIC 或导出长截图时可能需要联网加载同站点的解码或压缩模块，照片不会上传。

## 运行

建议 Node.js 22。执行 `npm ci`，再执行 `npm run dev`。点击「试试示例图」即可体验，无需提供私人照片。`npm test` 运行回归测试，`npm run build` 进行类型检查并生成 `dist/`，`npm run preview` 可预览构建产物。

## 发布到 GitHub Pages

1. 在目标 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 把本项目（包括 `.github/workflows/pages.yml` 和 `package-lock.json`）推送到该仓库的 `main` 分支。无需提交 `dist` 或 `node_modules`。
3. 在 Actions 查看部署结果；也可手动运行 `Deploy 猫塞克 to GitHub Pages`。工作流运行测试和构建后，仅发布 `dist/`。使用相对资源路径，支持 `https://用户名.github.io/仓库名/` 子路径。

参考：[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 保护范围和使用限制

- 支持静态 JPG、PNG、WebP、HEIC / HEIF。单张照片上限 32 MB、5000 万像素，通常单边不超过 16384 像素；竖向长截图最高 32767 像素。自定义贴纸上限 8 MB、600 万像素，每次编辑最多导入 10 张。GIF、动图和 HEIF 序列请先转成静态图片。
- **iPhone 照片**：选择 HEIC / HEIF 后优先使用浏览器原生解码，失败时按需加载 [heic-to](https://github.com/hoppergee/heic-to) 的 CSP 版本，转换成临时 PNG 用于编辑。普通照片导出 JPG，只保留静态画面，不复制原容器、附加视频、深度图和拍摄信息。部分编码、低内存设备可能无法打开，请在相册中先转 JPG。应用不处理单独的 MOV 文件。
- **聊天长截图**：高度达到宽度 3 倍时，按画布宽度显示。用「长图定位」滑条跳转，或点「移动」后拖动画布，再点「回到打码」。默认分块重绘为原尺寸 PNG，可取消并继续编辑，导出后在预览窗上下滑动检查。手机仍需能解码整张原图和预览图，内存不足时请分段截图。
- 在照片上点按或拖出矩形，拖动矩形移动，拉手柄伸缩。虚线框内有不透明底色，框外的贴纸装饰不属于保证遮挡的范围。透明自定义贴纸会垫白。导出前检查预览，尤其注意边缘、倒影和背景。原图不会被覆盖。
- 「严格」默认清除所有可选元信息。「分享」只保留拍摄参数。「基础」移除位置、作者和其他标识，但仍可能保留设备型号、序列号、时间。仅 JPEG 可以按检测到的白名单字段逐项保留；PNG 和 WebP 统一导出为清理后的 PNG。未检测到可列出字段不代表原文件没有其他元信息。
- 只清理且满足条件的 JPEG 会保留原压缩像素流。普通画布重绘、HEIC 兼容转换、选择保留部分 EXIF 的 JPEG 长图重绘，最多 1600 万像素、单边最多 8192 像素，缩小会在预览中提示。JPEG 质量参数为 0.98。重绘可能导致颜色、压缩或尺寸变化，不能保证广色域、HDR 或逐像素不变。
- 页面内返回有未保存确认，浏览器刷新或关闭会尝试触发系统提醒。手机强制关闭、后台被回收、浏览器禁止弹窗等情况不保证触发；不持久化草稿。点击下载不等于系统保存成功，请在相册或下载目录确认后再离开。

## 技术调研与选择

- [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 与指针捕获统一处理触摸、触控笔和鼠标。选区使用原图坐标，缩放和响应式布局不会改变导出的保护范围。取消手势时丢弃本次未完成的变更。历史只记录遮挡对象，不为每一步复制整张照片。
- 贴纸用参数化 SVG 绘制。根据长宽比延长狗身、重新排列羊群、增加雪糕层数，避免单纯把固定图标拉宽。预览和导出复用同一套布局；[Canvas.toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) 在不透明底色上合成贴纸并生成单层图片，保护区边界向外取整。没有模糊或低分辨率马赛克。
- 长截图分块复用一张最多 524288 像素的画布，逐块合成遮挡和延伸到相邻块的装饰，再由 [fflate](https://github.com/101arrowz/fflate) 将 RGBA 扫描行写入同一个 PNG 压缩流，只输出 IHDR、IDAT、IEND。构建时在 `dist/image-codecs.txt` 中附带图像编解码库的来源和许可证。
- 对比 [exifr](https://github.com/MikeKovarik/exifr) 的多格式读取能力与 [piexifjs](https://piexifjs.readthedocs.io/en/latest/functions.html) 的 JPEG EXIF 写入能力后，采用受限 TIFF 标签读取和 `piexif.dump` 白名单重建。GPS 坐标、半球、海拔统一处理；不回写原始 EXIF 块、缩略图、厂商私有数据、XMP、IPTC 或尾随数据。JPEG 遍历所有扫描段；方向、色彩或编码不符合无损路径要求时改用重绘。
- [beforeunload 的移动端限制](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event)决定了不能只依靠关闭提示，所以同时使用站内确认、浏览器返回处理和导出预览。照片仅在当前编辑会话中持有，退出时释放对象 URL。

## 素材

猫爪标志和 15 款参数化贴纸以 SVG 绘制。首页猫爪护信插画参考猫爪照片生成，使用本地透明 WebP。标题使用 [ZCOOL KuaiLe](https://fontsource.org/fonts/zcool-kuaile) 字形子集，授权见 `public/OFL.txt`。[示例猫咪照片](https://images.unsplash.com/photo-1573865526739-10659fec78a5) 来自 Unsplash（[许可](https://unsplash.com/license)），原始信息已移除；演示用坐标、时间、相机、作者等均为模拟数据。`scripts/assets.py` 仅供开发时重新生成标题字体和示例照片，依赖 Python、Pillow、fonttools 和 brotli；运行网页和部署时不需要它，也不会向 Unsplash 请求素材。
