/**
 * Skills Demo - 技能管理
 *
 * 用法: npx tsx examples/skills-demo.ts --token <gateway-token>
 *       或在 examples/.env 中设置 OPENCLAW_GATEWAY_TOKEN
 *
 * 展示:
 *   - 查看技能列表和状态
 *   - 通过 clawhub / local 安装技能
 *   - 更新技能
 *   - 查看技能提供的命令
 */

import path from 'node:path'
import os from 'node:os'
import { GatewayClient } from '../src/index.js'
import { loadArgs } from './common.js'

const args = loadArgs()

const client = new GatewayClient({
  url: args.url,
  clientId: 'gateway-client',
  clientMode: 'node',
  identityPath: path.join(os.homedir(), '.openclaw', 'device-identity.json'),
  token: args.token,

  onReady: () => runSkillsDemo(),
  onError: (err) => console.error('[Error]', err.message),
})

async function runSkillsDemo(): Promise<void> {
  try {
    // 1. 查看技能状态
    console.log('=== Skills Status ===')
    const skillsStatus = await client.skills.status()

    console.log(`\nSkills (${skillsStatus.skills.length} total):`)
    for (const skill of skillsStatus.skills) {
      const status =
        skill.disabled ? 'disabled' :
        skill.eligible ? 'eligible' :
        skill.bundled ? 'bundled' : 'available'
      console.log(
        `  ${skill.emoji ?? '  '} ${skill.skillKey ?? skill.name} [${status}] - ${(skill.description ?? '').slice(0, 60)}`
      )
      if (skill.missing?.bins?.length) {
        console.log(`      missing bins: ${skill.missing.bins.join(', ')}`)
      }
    }

    // 2. 安装技能（clawhub）
    console.log('\n=== Install Skill (Clawhub) ===')
    await client.skills.installByClawhub('example-skill', '1.0.0')
    console.log('Skill installed')

    // 3. 更新技能配置（禁用）
    console.log('\n=== Update Skill ===')
    await client.skills.update('example-skill', { enabled: false })
    console.log('Skill disabled')

    // 4. 查看技能命令
    console.log('\n=== Skill Bins ===')
    const bins = await client.skills.bins()
    for (const bin of bins) {
      console.log(`  ${bin}`)
    }
  } catch (err) {
    console.error('Demo failed:', err)
  } finally {
    client.stop()
    process.exit(0)
  }
}

client.start()
