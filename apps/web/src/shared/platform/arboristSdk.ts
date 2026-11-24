/**
 * `@arborist/sdk` 的**唯一**入口垫片（Axiforge 消费）。
 *
 * 跨仓的本地开发形态：SDK 源码在 Hertz 的工作区里（`Hertz/arborist/sdk`），没有
 * registry 可装，所以这里用一条相对路径把契约接进来。全仓只许这一个文件这么写——
 * 其余代码从本模块 import。
 *
 * 换成正经依赖只动这一行：
 *   `"@arborist/sdk": "link:../../Hertz/arborist/sdk"` + `export * from '@arborist/sdk'`
 * 到那时也别把 SDK 的实现抄进本仓：契约的**唯一作者**不在 Axiforge。
 */

export * from '../../../../../../Hertz/arborist/sdk/src/index'
