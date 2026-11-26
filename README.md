<h1 align="center">TransLayers: Video Layered Depth Recovery in Transparent Scenes</h1>

<p align="center">
  Jiyuan Hu<sup>1</sup> · Mingwei Li<sup>1,2</sup> · Zongxin Yang<sup>1</sup> · Yi Yang<sup>1</sup>
</p>
<p align="center">
  <sup>1</sup> College of Artificial Intelligence, Zhejiang University &nbsp;·&nbsp; <sup>2</sup> Zhongguancun Academy
</p>
<p align="center">
  <a href="https://little612pea.github.io/Translayers-site/"><img src="https://img.shields.io/badge/Project-Page-brightgreen" alt="Project page"></a>
  <a href="https://little612pea.github.io/Translayers-site/#film"><img src="https://img.shields.io/badge/Video-Overview-blue" alt="Video overview"></a>
  <a href="https://little612pea.github.io/Translayers-site/#comparisons"><img src="https://img.shields.io/badge/Interactive-Comparisons-teal" alt="Interactive comparisons"></a>
</p>

Official repository for **TransLayers**. Given a monocular RGB video, TransLayers predicts which surfaces each viewing ray meets and how far away they are, from the front of the glass to the scene beyond it.

[![A robot passes through a revolving glass door. Four depth maps show successive surfaces along a viewing ray. The lower panels compare predictions with ground truth and show examples from TransLayers-Vid.](assets/teaser.png)](assets/teaser.png)

## Overview

As the camera moves around a glass display case, the same point on its rear pane may be visible through the front pane alone or through both the pane and a goblet. Its 3D position stays fixed, but its layer index changes.

- **Task.** For each video frame, predict the depth and existence of up to four surfaces per pixel, ordered along the viewing ray.
- **Dataset.** TransLayers-Vid provides RGB videos of 600 synthetic scenes with frame-aligned depth maps, intersection validity, and camera poses.
- **Method.** S2S-DiT shares scene features across layers and predicts each surface separately. CVLM uses first-surface features from earlier views to recover surfaces that appear deeper in the current view.

## Citation

```bibtex
@misc{hu2026translayers,
  title  = {{TransLayers}: Video Layered Depth Recovery in Transparent Scenes},
  author = {Hu, Jiyuan and Li, Mingwei and Yang, Zongxin and Yang, Yi},
  year   = {2026},
  url    = {https://little612pea.github.io/Translayers-site/}
}
```
