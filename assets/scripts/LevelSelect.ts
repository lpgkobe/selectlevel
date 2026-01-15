import {
  _decorator,
  Component,
  Node,
  Label,
  Button,
  director,
  Color,
  instantiate,
  Sprite,
  Prefab,
  find,
  UITransform,
  ScrollView,
  Widget,
} from "cc";
// import Level from './Level';
const { ccclass, property } = _decorator;

// 关卡数据接口定义
export interface LevelInfo {
  level: number;
  passed: boolean;
  score?: number;
  timeUsed?: number;
}

// 扩展Window接口以添加关卡数据存储
declare global {
  interface Window {
    levelDataStorage?: Record<number, LevelInfo>;
  }
}

@ccclass("LevelSelect")
export class LevelSelect extends Component {
  @property(Node)
  levelContainer: Node = null;

  @property(ScrollView)
  scrollView: ScrollView = null;

  @property(Label)
  totalScoreLabel: Label = null;

  private totalScore: number = 0;
  private maxLevels: number = 100;

  start() {
    // 初始化关卡数据
    this.loadLevelData();
    this.generateLevelButtons();
    this.updateTotalScore();
  }

  // 加载关卡数据
  private loadLevelData() {
    const stored = localStorage.getItem("pushBoxLevelData");
    if (stored) {
      window.levelDataStorage = JSON.parse(stored);
    } else {
      // 初始化存储对象
      window.levelDataStorage = {};
      // 设置第一关为解锁状态
      window.levelDataStorage[0] = { level: 1, passed: false };
    }
  }

  // 生成关卡按钮
  private generateLevelButtons() {
    if (!this.levelContainer) {
      console.error("缺少必要的节点引用");
      return;
    }

    const buttonHeight = 120; // 按钮固定高度
    const spacing = 10; // 垂直间距
    const levelItem = find("Canvas/Level/Item");

    // 清空容器
    this.levelContainer.removeAllChildren();

    // 滚动容器起始位置
    const headerNode = find("Canvas/Header");
    const menuNode = headerNode?.getChildByName?.("Menu");
    let startY = -238; // 默认起始Y坐标

    if (headerNode) {
      const widget = headerNode.getComponent(Widget);
      if (widget) {
        const widgetTop = widget.top;
        // 最小偏移量
        let offset = 150;

        if (menuNode) {
          const menuNodeHeight = ~~menuNode.getComponent?.(UITransform)?.height;
          offset = Math.max(offset, menuNodeHeight + menuNodeHeight / 2);
        }

        // 设置起始Y坐标为Widget组件top
        startY = -(widgetTop + offset);
      }
    }

    // 生成关卡按钮
    for (let i = 0; i < this.maxLevels; i++) {
      const levelButton = this.createLevelButton(
        levelItem,
        i,
        startY,
        buttonHeight,
        spacing
      );
      this.levelContainer.addChild(levelButton);
    }

    // 更新容器高度以支持滚动
    const contentUITransform = this.levelContainer.getComponent(UITransform);
    if (contentUITransform) {
      const totalHeight = this.maxLevels * (buttonHeight + spacing) - spacing;
      contentUITransform.setContentSize(
        contentUITransform.width,
        totalHeight - startY
      );
    }

    // 确保ScrollView配置正确
    if (this.scrollView) {
      this.scrollView.vertical = true;
      this.scrollView.horizontal = false;
      this.scrollView.content = this.levelContainer;
      // 滚动到顶部
      this.scrollView.scrollToTop();
    } else {
      console.warn("未找到ScrollView组件，关卡列表可能无法滚动。");
    }
  }

  // 创建单个关卡按钮
  private createLevelButton(
    levelItem: Node,
    levelIndex: number,
    startY: number,
    buttonHeight: number,
    spacing: number
  ): Node {
    const buttonNode = instantiate(levelItem);
    buttonNode.active = true;

    // 设置按钮高度为固定120
    const uiTransform = buttonNode.getComponent(UITransform);
    if (uiTransform) {
      uiTransform.setContentSize(uiTransform.width, 120);
    }

    buttonNode.setPosition(
      0,
      startY - levelIndex * (buttonHeight + spacing),
      0
    );

    // 设置按钮文本
    const labelNode = buttonNode.getChildByName("Label");
    if (labelNode) {
      const levelLabel = labelNode.getComponent(Label);
      if (levelLabel) {
        levelLabel.string = `${levelIndex + 1}`;
      }
    }
    // 设置按钮状态和点击事件
    const button = buttonNode.getComponent(Button);
    if (button) {
      // 第一关始终可点击，其他关卡需要前一关通过才能点击
      const isUnlock =
        levelIndex === 0 || window.levelDataStorage?.[levelIndex - 1]?.passed;
      button.interactable = isUnlock;

      // 设置按钮样式（根据是否通过和解锁状态）
      this.updateButtonStyle(buttonNode, levelIndex, isUnlock);

      // 添加点击事件
      button.node.on(Button.EventType.CLICK, () => {
        this.selectLevel(levelIndex);
      });
    }

    return buttonNode;
  }

  // 更新按钮样式
  private updateButtonStyle(
    buttonNode: Node,
    levelIndex: number,
    isUnlock: boolean
  ) {
    const levelInfo = window.levelDataStorage?.[levelIndex];

    // 更新背景样式
    const bgSprite = buttonNode.getComponent(Sprite);
    if (bgSprite) {
      if (levelInfo?.passed) {
        // 已通过关卡的样式 - 浅绿色
        bgSprite.color = new Color(200, 240, 200, 255);
      } else if (isUnlock) {
        // 未通过但已解锁关卡的样式 - 白色
        bgSprite.color = new Color(255, 255, 255, 255);
      } else {
        // 未解锁关卡的样式 - 浅灰色
        bgSprite.color = new Color(200, 200, 200, 255);
      }
    }

    // 更新分数显示 --- todo ...
    const scoreNode = buttonNode.getChildByName("Score");
    if (scoreNode) {
      const scoreLabel = scoreNode.getComponent(Label);
      if (scoreLabel) {
        if (levelInfo?.score && levelInfo.score > 0) {
          scoreLabel.string = `${levelInfo.score}斤`;
          scoreLabel.node.active = true;
        } else {
          scoreLabel.string = "";
          scoreLabel.node.active = false;
        }
      }
    }
  }

  // 选择关卡
  private selectLevel(levelIndex: number) {
    console.log(`选择了关卡 ${levelIndex + 1}`);

    // 保存选择的关卡，供Game场景使用
    localStorage.setItem("selectedPushBoxLevel", levelIndex.toString());

    // 跳转到游戏场景（home场景）
    director.loadScene("home");
  }

  // 更新总分显示
  private updateTotalScore() {
    this.totalScore = 0;
    let passedLevels = 0;

    // 计算所有已通过关卡的总分和通过数量
    for (let i = 0; i < this.maxLevels; i++) {
      const levelInfo = window.levelDataStorage?.[i];
      if (levelInfo?.score) {
        this.totalScore += levelInfo.score;
      }
      if (levelInfo?.passed) {
        passedLevels++;
      }
    }

    // 更新UI显示
    if (this.totalScoreLabel) {
      this.totalScoreLabel.string = `总分：${this.totalScore}斤 (${passedLevels}/${this.maxLevels}关)`;
    }
  }

  // 返回欢迎界面
  public goToWelcome() {
    // 检查是否存在welcome场景，如果不存在则跳转到home场景
    try {
      director.loadScene("welcome");
    } catch (error) {
      console.warn("welcome场景不存在，跳转到home场景");
      director.loadScene("home");
    }
  }
}
