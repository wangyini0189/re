# how_to_use_ida Writeup

> 题目方向：Reverse / 逆向入门
> 难度：新生向
> 附件：`how_to_use_ida`（Linux x86-64 ELF，未 strip）、`tools/part8_ida.py`
> 目标：程序里藏有 10 段 flag 碎片，按 1→10 用 `_` 连接，外面套 `flag{...}`

## 最终答案

```text
flag{str1ngs_d3c0mp1l3_xr3f5_h3xdump_gr4ph_p4tch_cr3at3_scr1pt_3xp0rt_s34rch}
```

## 环境与准备

- IDA 7.x / 8.x / 9.x（本文截图使用 IDA，F5 需要 Hex-Rays；IDA Free 可参考各段“汇编替代方案”）
- 程序运行：Linux 环境或 WSL

```bash
chmod +x how_to_use_ida
./how_to_use_ida              # 查看内置提示
./how_to_use_ida --self-test  # 小自检
./how_to_use_ida check 'flag{...}'
```

用 IDA 打开后等自动分析完成（状态栏 `AU: idle`），先打开 Strings（Shift+F12）、Functions、Names、Segments 几个窗口建立“地图”。

程序对提交的格式校验逻辑如下（`check_flag` 中）：

![格式提示](images/00_flag_format.png)

即必须形如 `flag{part1_part2_..._part10}`，正好 10 段，用 `_` 分隔。

---

## 第 1 段：str1ngs —— Strings 窗口

**对应提示 01：Some secrets are just strings.**

操作：

1. 打开 **Strings** 窗口（`Shift+F12`）。
2. 在 `.rodata` 中找到字符串 `part1: str1ngs`。
3. `part1: ` 是题面前缀，真正的碎片是后面的 `str1ngs`。

![Strings 窗口中的 part1: str1ngs](images/01_strings_window.png)

**注意**：Strings 窗口里还能看到 `flag{th1s_1s_a_d3c0y}`，这是干扰项（decoy），不是真正的 flag。

第 1 段：`str1ngs`

---

## 第 2 段：d3c0mp1l3 —— 伪代码（F5）+ 数据交叉引用 + 异或

**对应提示 02：Arithmetic fools the listing, not the pseudocode.**

操作：

1. 在 Functions 窗口找到 `build_02`，双击进入，按 `F5` 查看伪代码。

![build_02 伪代码](images/02_build02_pseudocode.png)

核心逻辑：

```c
for ( i = 0; i <= 8; ++i )
    *(_BYTE *)(i + a1) = g_k2_02[i] ^ g_k1_02[i];
```

2. 双击 `g_k1_02` / `g_k2_02` 跳到数据定义处，可以看到两个数组的字节内容。

![g_k1_02 与 g_k2_02 数据](images/02_data_gk1_gk2.png)

3. 选中数据，右键 **Export data**，选择 `hex string (spaced)` 导出：

![导出 g_k1_02](images/02_export_k1.png)

```
g_k1_02 = 13 37 5A 2C 71 0B 44 66 29
```

![导出 g_k2_02](images/02_export_k2.png)

```
g_k2_02 = 77 04 39 1C 1C 7B 75 0A 1A
```

4. 两组字节逐位异或（可用在线异或工具或 Python）：

![异或工具输出 d3c0mp1l3](images/02_xor_result.png)

计算过程：

```
13 ^ 77 = 64 'd'      37 ^ 04 = 33 '3'
5A ^ 39 = 63 'c'      2C ^ 1C = 30 '0'
71 ^ 1C = 6D 'm'      0B ^ 7B = 70 'p'
44 ^ 75 = 31 '1'      66 ^ 0A = 6C 'l'
29 ^ 1A = 33 '3'
```

第 2 段：`d3c0mp1l3`

---

## 第 3 段：xr3f5 —— 交叉引用与函数指针表

**对应提示 03：Nobody calls it directly, but a table keeps its address.**

操作：

1. 在 Functions 窗口找到 `build_03`，按 `X` 查看交叉引用——发现**没有任何函数直接调用它**。
2. 查看 `.data` 段中的函数指针表 `g_dispatch_03`，`build_03` 的地址（0x401283）就在表里，由 `dispatch_03(index, buf)` 通过 `index & 3` 间接调用。
3. 查看 `build_03` 的伪代码：

![build_03 伪代码](images/03_build03_pseudocode.png)

```c
*a1 = 120;      // 'x'
a1[1] = 114;    // 'r'
a1[2] = 51;     // '3'
a1[3] = 102;    // 'f'
a1[4] = 53;     // '5'
a1[5] = 0;
```

三个 `decoy_03_a/b/c` 只写入 `a`/``b`/`c`，是干扰项。

第 3 段：`xr3f5`

---

## 第 4 段：h3xdump —— 自定义节 .secret4 与十六进制视图

**对应提示 04：One section is neither .text nor .data.**

操作：

1. 打开 **Segments** 窗口，可以看到一个非标准节 `.secret4`（地址 0x402650，8 字节）。
2. 双击进入 Hex View，字节为：

```
E8 B3 F8 E4 F5 ED F0 80
```

3. 查看 `build_04` 的伪代码，对前 7 字节做 `& 0x7F`：

![build_04 伪代码](images/04_build04_pseudocode.png)

```c
for ( i = 0; i <= 6; ++i )
    *(_BYTE *)(i + a1) = g_blob_04[i] & 0x7F;
```

4. 导出 `.secret4`（`g_blob_04`）的字节以方便计算：

![导出 g_blob_04](images/04_export_g_blob.png)

计算：

```
E8 & 7F = 68 'h'      B3 & 7F = 33 '3'
F8 & 7F = 78 'x'      E4 & 7F = 64 'd'
F5 & 7F = 75 'u'      ED & 7F = 6D 'm'
F0 & 7F = 70 'p'
```

第 4 段：`h3xdump`

---

## 第 5 段：gr4ph —— 图视图（Graph View）走状态机

**对应提示 05：Do not read the listing, follow the graph.**

操作：

1. 进入 `build_05`，按 `空格` 切换到图视图（Graph View）。
2. 这是一个由跳转表驱动的状态机：每个 case 往缓冲区某个位置写一个字符，并设置下一个状态。
3. **别顺着反汇编列表读，顺着图走**。初始状态为 0，依次经过：

| 状态(case) | 写入位置 | 字符 | 下一状态 |
|---|---|---|---|
| case 0 | buf[0] | 'g' | 3 |
| case 3 | buf[1] | 'r' | 7 |
| case 7 | buf[2] | '4' | 2 |
| case 2 | buf[3] | 'p' | 9 |
| case 9 | buf[4] | 'h' | 5（退出） |

各 case 的截图：

![case 0：写入 'g'，下一状态 3](images/05_case0_g.png)

![case 3：写入 'r'，下一状态 7](images/05_case3_r.png)

![case 7：写入 '4'，下一状态 2](images/05_case7_4.png)

![case 2：写入 'p'，下一状态 9](images/05_case2_p.png)

![case 9：写入 'h'，下一状态 5（退出）](images/05_case9_h.png)

![default case 5：状态置 5，退出循环](images/05_default_case5.png)

拼出的字符串为 `gr4ph`。

第 5 段：`gr4ph`

---

## 第 6 段：p4tch —— 条件跳转 + Patch

**对应提示 06：A conditional jump stands in the way.**

操作：

1. 进入 `build_06`，按 `F5` 查看伪代码：

![build_06 伪代码](images/06_build06_pseudocode.png)

```c
if ( g_unlocked_06 == 1 )
{
    for ( i = 0; i <= 4; ++i )
        a1[i] = g_enc_06[i] ^ 0x5A;
    a1[5] = 0;
}
else
{
    result = a1;
    *a1 = 0;
}
```

2. 关键在 `cmp eax, 1; je ...` 这个条件跳转：`g_unlocked_06`（0x4040A0）默认为 0，会走 else 分支返回空串。
3. 加密数据 `g_enc_06`（0x4020C0）为 `2A 6E 2E 39 32`，可以直接导出：

![导出 g_enc_06](images/06_export_g_enc_06.png)

4. 两种做法：
   - **静态**：把 `g_enc_06` 的 5 个字节逐字节 `^ 0x5A`：

     ![异或工具解出 p4tch](images/06_xor_result.png)

     `2A 6E 2E 39 32` → `p4tch`
   - **Patch**：把 `g_unlocked_06` 的值改成 1，或把该条件跳转 patch 掉，再运行 `--self-test`，会打印 `stage 06 status: unlocked (p4tch)`。

第 6 段：`p4tch`

---

## 第 7 段：cr3at3 —— .blob7 的字节其实是代码

**对应提示 07：These bytes are not data.**

操作：

1. `.blob7` 节（0x402664，28 字节）在 Hex View 中看起来像数据：
   `C6 07 63 C6 47 01 72 ...`
2. 在 `.blob7` 里按 `U`（undefine）取消定义，再按 `C`（code）识别成代码，最后按 `P` 创建函数，得到：

```asm
mov byte ptr [rdi], 0x63     ; 'c'
mov byte ptr [rdi+1], 0x72   ; 'r'
mov byte ptr [rdi+2], 0x33   ; '3'
mov byte ptr [rdi+3], 0x61   ; 'a'
mov byte ptr [rdi+4], 0x74   ; 't'
mov byte ptr [rdi+5], 0x33   ; '3'
mov byte ptr [rdi+6], 0
ret
```

3. `run_07_blob` 用 `mmap` 把这段字节映射成可执行内存后调用，写入缓冲区。

> （此处可补充 .blob7 反汇编为代码后的截图）

第 7 段：`cr3at3`

---

## 第 8 段：scr1pt —— 用 IDAPython 脚本读字节

**对应提示 08：Let a script read the bytes for you.**

操作：

1. 进入 `build_08`，按 `F5` 查看伪代码：

![build_08 伪代码](images/08_build08_pseudocode.png)

```c
n55 = 55;                              // 0x37
for ( i = 0; i <= 5; ++i )
{
    *(_BYTE *)(i + a1) = n55 ^ g_asset_08[i];
    n55 += g_asset_08[i] + 17;
}
```

2. 菜单 **File → Script file...**（`Alt+F7`），选择 `tools/part8_ida.py`，在 Output 窗口查看结果。脚本做的就是上面这段链式异或。
3. `g_asset_08`（0x4020D0）的字节为：

![导出 g_asset_08](images/08_export_g_asset_08.png)

```
44 EF FE AA 26 F9 11 22 33 44 55 66 77 88 99 AA
```

前 6 个字节参与运算：

```
0x44 ^ 0x37 = 's'    key = (0x37+0x44+0x11)&0xFF = 0x8C
0xEF ^ 0x8C = 'c'    key = (0x8C+0xEF+0x11)&0xFF = 0x8C
0xFE ^ 0x8C = 'r'    key = (0x8C+0xFE+0x11)&0xFF = 0x9B
0xAA ^ 0x9B = '1'    key = (0x9B+0xAA+0x11)&0xFF = 0x56
0x26 ^ 0x56 = 'p'    key = (0x56+0x26+0x11)&0xFF = 0x8D
0xF9 ^ 0x8D = 't'
```

脚本 `COUNT = 6` 正好覆盖 6 个字节，Output 窗口输出 `part8 = scr1pt`。

第 8 段：`scr1pt`

---

## 第 9 段：3xp0rt —— 动态符号表里的签名

**对应提示 09：The dynamic symbol table keeps a signature.**

操作：

1. 打开 **Names** 窗口，在动态符号中可以找到 `license_signature`。
2. 进入 `license_signature`，伪代码/汇编显示它依次写入：
   `0x33 0x78 0x70 0x30 0x72 0x74`

```c
*a1 = 0x33;      // '3'
a1[1] = 0x78;    // 'x'
a1[2] = 0x70;    // 'p'
a1[3] = 0x30;    // '0'
a1[4] = 0x72;    // 'r'
a1[5] = 0x74;    // 't'
```

第 9 段：`3xp0rt`

---

## 第 10 段：s34rch —— 搜索 DE AD BE EF

**对应提示 10：Search the binary for DE AD BE EF.**

操作：

1. 在反汇编/十六进制窗口按 `Alt+B`（Binary search），搜索字节序列 `DE AD BE EF`。
2. 会定位到 `.flag10` 节（0x402658）：

```
DE AD BE EF D6 96 91 D7 C6 CD A5 00
```

3. 查看 `build_10` 伪代码：从偏移 +4 开始，对 6 个字节异或 `0xFFFFFFA5`（实际取低 8 位 `0xA5`）：

![build_10 伪代码](images/10_build10_pseudocode.png)

```c
for ( i = 0; i <= 5; ++i )
    *(_BYTE *)(i + a1) = g_marker_10[i + 4] ^ 0xA5;
```

```
D6 ^ A5 = 73 's'      96 ^ A5 = 33 '3'
91 ^ A5 = 34 '4'      D7 ^ A5 = 72 'r'
C6 ^ A5 = 63 'c'      CD ^ A5 = 68 'h'
```

前 4 个字节 `DE AD BE EF` 只是搜索锚点。

第 10 段：`s34rch`

---

## 组装与验证

10 段按 1→10 用 `_` 连接，外面套 `flag{...}`：

```text
flag{str1ngs_d3c0mp1l3_xr3f5_h3xdump_gr4ph_p4tch_cr3at3_scr1pt_3xp0rt_s34rch}
```

用 `check` 逐段验证：

```bash
./how_to_use_ida check 'flag{str1ngs_d3c0mp1l3_xr3f5_h3xdump_gr4ph_p4tch_cr3at3_scr1pt_3xp0rt_s34rch}'
```

`check_flag` 的判定方式是：按 `_` 切成 10 段，每段计算 FNV-1a 64 哈希，与 `g_part_hash` 表中的 10 个值比对，全部匹配才输出 `flag accepted`。

理论上应输出：

```
[*] how_to_use_ida checker
[+] part 01: OK
[+] part 02: OK
...
[+] part 10: OK
[+] all 10 fragments are correct. flag accepted!
[+] now go teach somebody else how to use IDA.
```

## 各段功能对照表

| 段 | 内容 | 对应 IDA 功能 |
|---|---|---|
| 1 | str1ngs | Strings 窗口 |
| 2 | d3c0mp1l3 | F5 伪代码 + 数据导出 + 异或 |
| 3 | xr3f5 | 交叉引用（X）+ 函数指针表 |
| 4 | h3xdump | Segments 窗口 + 十六进制视图 |
| 5 | gr4ph | Graph View 图视图 |
| 6 | p4tch | 条件跳转 + Patch |
| 7 | cr3at3 | 字节转代码（U/C/P） |
| 8 | scr1pt | IDAPython 脚本 |
| 9 | 3xp0rt | Names / 动态符号表 |
| 10 | s34rch | 二进制搜索 DE AD BE EF |
