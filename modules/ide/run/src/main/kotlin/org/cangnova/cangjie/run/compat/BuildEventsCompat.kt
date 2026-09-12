/*
 * Copyright 2025 LinQingYing. and contributors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package org.cangnova.cangjie.run.compat

import com.intellij.build.FilePosition
import com.intellij.build.events.BuildEvents
import com.intellij.build.events.BuildEventsNls
import com.intellij.build.events.MessageEvent
import com.intellij.build.events.StartEvent
import com.intellij.execution.process.ProcessOutputType
import org.jetbrains.annotations.Nls

/**
 * BuildEvents 兼容层 - Builder 版本 (261)
 *
 * IntelliJ Platform 261 起，事件工厂改为「必填参数入构造 + Builder 补可选字段」：
 * `start(id, message)` / `finish(id, message, result)` / `fileMessage(message, kind, filePosition)` /
 * `output(message)`，不再提供 `withId` / `withMessage` / `withStartId` / `withKind`。
 */

/**
 * 创建 StartEvent
 */
fun createStartEvent(
    id: Any,
    parentId: Any?,
    eventTime: Long,
    @BuildEventsNls.Message message: String
): StartEvent {
    return BuildEvents.getInstance()
        .start(id, message)
        .withParentId(parentId)
        .withTime(eventTime)
        .build()
}

/**
 * 创建 FinishEvent
 */
fun createFinishEvent(
    id: Any,
    parentId: Any?,
    eventTime: Long,
    @BuildEventsNls.Message message: String,
    result: com.intellij.build.events.EventResult
): com.intellij.build.events.FinishEvent {
    return BuildEvents.getInstance()
        .finish(id, message, result)
        .withParentId(parentId)
        .withTime(eventTime)
        .build()
}

/**
 * 创建 FileMessageEvent
 */
fun createFileMessageEvent(
    parentId: Any,
    kind: MessageEvent.Kind,
    @BuildEventsNls.Title group: String,
    @BuildEventsNls.Message message: String,
    @Nls detailedMessage: String?,
    filePosition: FilePosition
): MessageEvent {
    return BuildEvents.getInstance()
        .fileMessage(message, kind, filePosition)
        .withParentId(parentId)
        .withGroup(group)
        .withDescription(detailedMessage)
        .build()
}

/**
 * 创建 OutputBuildEvent
 *
 * 261 用 [ProcessOutputType] 表达 stdout / stderr。
 */
fun createOutputBuildEvent(
    parentId: Any,
    @BuildEventsNls.Message message: String,
    stdOut: Boolean
): com.intellij.build.events.BuildEvent {
    return BuildEvents.getInstance()
        .output(message)
        .withParentId(parentId)
        .withOutputType(if (stdOut) ProcessOutputType.STDOUT else ProcessOutputType.STDERR)
        .build()
}
