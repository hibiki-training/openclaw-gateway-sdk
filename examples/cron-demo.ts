/**
 * Cron Demo - 定时任务管理
 *
 * 用法: npx tsx examples/cron-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 查看定时任务状态
 *   - 创建 / 更新 / 删除定时任务
 *   - 立即触发执行
 *   - 查询执行历史
 */

import path from 'node:path'
import os from 'node:os'
import { GatewayClient, type CronJob } from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: () => runCronDemo(),
  onError: (err) => console.error('[Error]', err.message),
})

async function runCronDemo(): Promise<void> {
  try {
    // 1. 查看定时任务服务状态
    console.log('=== Cron Status ===')
    const status = await client.cron.status()
    console.log('Enabled:', status.enabled)
    console.log('Running jobs:', status.running)

    // 2. 创建定时任务 (sessionTarget: 'main' 需要 payload.kind: 'systemEvent')
    console.log('\n=== Create Cron Job ===')
    const job: CronJob = await client.cron.add({
      name: 'daily-summary',
      schedule: { kind: 'cron', expr: '0 9 * * *' }, // 每天 9:00
      sessionTarget: 'main',
      wakeMode: 'now',
      payload: {
        kind: 'systemEvent',
        text: 'Generate a daily summary of yesterday\'s conversations.',
      },
      enabled: true,
    })
    console.log('Created job:', { id: job.id, name: job.name })

    // 3. 列出所有任务
    console.log('\n=== List Cron Jobs ===')
    const jobs = await client.cron.list()
    for (const j of jobs) {
      const scheduleExpr =
        j.schedule.kind === 'cron' ? j.schedule.expr :
        j.schedule.kind === 'every' ? `every ${j.schedule.everyMs}ms` :
        j.schedule.kind === 'at' ? `at ${j.schedule.at}` : '?'
      console.log(
        `  [${j.id}] ${j.name} schedule="${scheduleExpr}" enabled=${j.enabled}`
      )
    }

    // 4. 更新任务
    console.log('\n=== Update Cron Job ===')
    const updated = await client.cron.update({
      id: job.id,
      patch: {
        schedule: { kind: 'cron', expr: '0 10 * * 1-5' }, // 工作日 10:00
        enabled: true,
      },
    })
    console.log('Updated job:', updated.id)

    // 5. 立即执行
    console.log('\n=== Run Cron Job Now ===')
    await client.cron.run({ id: job.id }, 'force')
    console.log('Triggered run')

    // 6. 查看执行历史
    console.log('\n=== Cron Run History ===')
    const runsResult = await client.cron.runs({ id: job.id, limit: 10 })
    for (const r of runsResult.entries) {
      console.log(
        `  ts=${r.ts} status=${r.status ?? 'N/A'} error=${r.error ?? 'none'}`
      )
    }

    // 7. 删除任务
    console.log('\n=== Remove Cron Job ===')
    await client.cron.remove({ id: job.id })
    console.log('Job removed')
  } catch (err) {
    console.error('Demo failed:', err)
  } finally {
    client.stop()
    process.exit(0)
  }
}

client.start()
