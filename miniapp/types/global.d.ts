/// <reference types="@tarojs/taro" />

declare module "*.png";
declare module "*.jpg";
declare module "*.scss";
declare module "*.css";
declare module "*.json" {
  const value: any;
  export default value;
}

declare function defineAppConfig(config: any): any;
declare function definePageConfig(config: any): any;
