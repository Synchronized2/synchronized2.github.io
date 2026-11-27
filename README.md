# 三维场景集

太阳系包含八大行星、月球和银河系。蓬莱仙岛默认进入夏季雨夜，可拖动、缩放、点击取景，切换四季与昼夜。古筝与环境声可独立开启。春日樱花站台包含可点击发车的粉色列车、售货机、发光站牌，以及强风模式。

[潮汐游乐岛](./park.html)提供六座可登乘的设施、全岛俯瞰和乘坐视角，可切换日落、晴昼、夜游和下雪。碰碰车支持方向键、WASD 和屏幕方向按钮。

## 本地预览

```powershell
python -m http.server 4173
```

访问 `http://127.0.0.1:4173/`。

## 部署

项目不需要后端、数据库或构建步骤。推送到 GitHub 仓库并开启 GitHub Pages 后即可直接访问。

页面通过 jsDelivr 加载 Three.js，因此首次打开时需要网络连接。天体纹理均保存在仓库内，不依赖第三方纹理服务器。

## 集成的开源场景

- [《夕凪の街角》](./scenes/yunagi-street/index.html)支持旋转、缩放、平移、天气切换和动画暂停。首次运行从 jsDelivr 加载 Three.js。
- [《黑洞与紫罗兰》](./scenes/black-hole-and-violets/index.html)使用 WebGL 2。滚轮、捏合或加减键调整焦距。打开地址时添加 `?quality=low` 可降低画质。

两部作品源自碳基生物的《Vibe 大赏》，集成版本固定在提交 `8a5d8ef`。作品代码使用 MIT 许可，第三方资源各自的许可随作品保存。 [上游源码与说明](https://github.com/random4300/vibe-coding-projects/tree/8a5d8ef6eded063b7a9aba215918d029b7d4570b)

## 开源参考

- [Three.js](https://github.com/mrdoob/three.js)（MIT）：WebGL 场景、几何体与 ShaderMaterial；太阳的程序化流动表面参考官方 `webgl_shader_lava` 示例思路重新实现。
- [THREEx Planets](https://github.com/jeromeetienne/threex.planets)（MIT）：行星大气层与边缘辉光的视觉思路。
- [Solar System Scope Planet Textures](https://www.solarsystemscope.com/textures/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）：水星、金星、地球、月球、火星、木星、土星、天王星和海王星的 2K 纹理。纹理基于 NASA 高程、Blue Marble、Messenger、Viking、Cassini 与 Hubble 等公开观测数据制作。
- [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)：行星直径、自转方向、轴倾角与扁率等物理参数参考。

太阳噪声、粒子、轨道与交互效果在浏览器中实时生成；天体表面使用上述署名纹理。

蓬莱古筝伴奏使用七个真实古筝采样，在浏览器中移调和演奏。采样由 XSXB-Band-Samples 整理，上游为 Pufermufin 的 Freesound 录音，使用 CC0 1.0。首次播放时按需加载。 [采样来源](https://github.com/sparklecatta-lang/XSXB-Band-Samples/tree/4ce222ecff5f6f1e38470b1e8b22eb31b1a3a040/samples/guzheng) · [原录音](https://freesound.org/people/Pufermufin/sounds/396868/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

线上地址：<https://synchronized2.github.io/>
