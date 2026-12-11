# Azuma 3D Teardown Simulator

Mô phỏng kỹ thuật tương tác dành cho đoàn tàu LNER Azuma thuộc họ Hitachi Class 800/801/802. Dự án trình bày cấu hình đoàn tàu, khoang hành khách, cụm nguồn MTU, hệ truyền lực, bogie, pantograph, buồng lái và quy trình bảo trì dưới dạng một trang HTML 3D có thể vận hành ngoại tuyến.

Tài nguyên chính của dự án:

- Giao diện tương tác: `teardown-out/dist/azuma-live.html`
- Demo Azuma 3D với điều hướng khoang và buồng lái: `dist/azuma-demo.html`
- Trang film trình chiếu: `teardown-out/dist/azuma-film.html`
- Video hoàn chỉnh: `teardown-out/azuma-film.mp4`
- Kịch bản 240 giây: `azuma-film/timeline.json`
- Bản ghi đánh giá các beat: `teardown-out/azuma-film_sheets/`

## Cách xây dựng dự án

### 1. Thu thập và kiểm tra tài liệu

Các tài liệu PDF trong `docs/` được trích xuất và đối chiếu với ảnh trong `images/`. Bộ nghiên cứu sau đó được tổng hợp thành cơ sở kiến thức trong `research/`.

Hai tệp là nguồn dữ liệu kỹ thuật duy nhất trong lúc chạy:

- `research/azuma_model_database.json`
- `research/simulation_parameters.json`

Các tệp hỗ trợ trong `research/` mô tả kích thước, powerpack, truyền lực, bogie, toa tàu, quan hệ giữa các subsystem và giới hạn của dữ liệu.

Nguyên tắc quan trọng:

- Giá trị đã có nguồn được hiển thị cùng trích dẫn và mức tin cậy.
- Hình học bị thiếu dữ liệu được đánh dấu là hình minh họa hoặc schematic.
- Không tự suy diễn kích thước, công suất, vòng quay, áp suất hoặc tải trục khi tài liệu không cung cấp.
- Cấu trúc tàu Class 801 không được mô phỏng như tàu diesel thường trực.

### 2. Xây dựng dữ liệu runtime

Kiến trúc mã được chia theo một state thống nhất:

```text
azuma-shared/
  data.js       # Nạp dữ liệu kỹ thuật
  state.js      # Tính toán trạng thái vận hành duy nhất
  train.js      # Hình học đoàn tàu và khoang toa
  powerpack.js  # Engine, generator và cụm thiết bị
  traction      # Luồng công suất trong train.js/console.js
  stage.js      # Camera, ánh sáng và cutaway
  console.js    # Panel kỹ thuật, biểu đồ và nhãn nguồn
  tour.js       # Chế độ tham quan tự động
  film.js       # Render film theo timeline

azuma-live/     # Cổng tương tác thời gian thực
azuma-film/     # Cổng render và timeline quay phim
```

Mọi chuyển động phải xuất phát từ state chung: tốc độ, throttle, brake, RPM, công suất truyền lực, góc quay bánh, trạng thái pantograph và trạng thái từng toa. Không để riêng từng mô hình hoặc panel tự tính hoặc tự tạo nhịp animation.

### 3. Tạo mô hình 3D

Mô hình được dựng bằng three.js trong mã, không dùng giá trị placeholder thay cho dữ liệu đã nghiên cứu.

- Toa trong cấu hình 5 toa dùng chiều dài được trích xuất từ tài liệu.
- Track gauge 1.435 mm được dùng cho đường ray.
- MTU 12V1600 dùng bore 122 mm và stroke 150 mm khi có trong cơ sở dữ liệu.
- Pantograph, bogie, cabin, nội thất và thiết bị dưới gầm được đánh dấu rõ là schematic nếu thiếu bản vẽ hoặc kích thước xác thực.
- Đèn, cửa, bánh, pantograph, piston và luồng công suất đều đồng bộ với state duy nhất.

Các bề mặt sử dụng studio lighting sáng, vật liệu PBR đơn giản, soft shadows, bloom mức vừa và edge highlighting để đọc rõ hệ thống ở kích thước màn hình lớn hoặc điện thoại.

### 4. Tạo các chế độ khai thác

Giao diện được tổ chức thành các chế độ:

1. **Exterior Overview** - toàn đoàn tàu và camera tổng thể.
2. **Formation Explorer** - lựa chọn toa A đến toa theo cấu hình.
3. **Passenger Interior** - first class, standard, buffet, toilet, hành lý và khu tiếp cận.
4. **MTU Powerpack** - engine, piston, crank, turbo, cooling, fuel và generator.
5. **Traction System** - luồng điện/diesel sang converter, motor và bánh.
6. **Bogie Explorer** - wheelset, suspension, brake và mô phỏng chuyển động.
7. **Pantograph System** - trạng thái hạ, nâng và tiếp xúc.
8. **Driver Cab** - throttle, brake, pantograph, đèn và cửa.
9. **Maintenance** - exploded view và cô lập từng subsystem.

Phần live còn có auto tour 240 giây gồm 10 beat. Người dùng tương tác sẽ lấy quyền điều khiển; sau 25 giây không hoạt động, tour tự tiếp tục.

## Chạy giao diện

Mở trực tiếp các bản build ngoại tuyến:

- `teardown-out/dist/azuma-live.html`
- `teardown-out/dist/azuma-film.html`

Không cần server hoặc tải asset bên ngoài.

## Khám phá tàu trong Azuma demo

Mở `dist/azuma-demo.html` để xem toàn đoàn tàu và điều hướng vào từng khoang hoặc hai buồng lái. Khi vào toa, thân tàu giữ nguyên và phong cảnh chỉ nhìn thấy qua cửa sổ; dùng WASD để đi, kéo chuột để nhìn, các phím mũi tên hoặc thanh điều hướng nhỏ để chuyển toa, và Escape để trở lại toàn cảnh. Thiết bị được giữ trong mô hình 3D thay vì liệt kê thành thẻ dữ liệu.

Hai buồng lái có kính chắn gió, bàn điều khiển quấn quanh, màn hình, đồng hồ, nút bấm, cần điều khiển và foot switch được dựng trực tiếp trong cảnh 3D.

Để dựng lại phần điều hướng sau khi cập nhật giao diện, chạy `node src/ui/build-train-walkthrough.mjs`.

## Build từ mã nguồn

Từ thư mục gốc dự án:

```powershell
node ".github\skills\teardown\sims\build.mjs" azuma-live
node ".github\skills\teardown\sims\build.mjs" azuma-film
```

Hoặc build cả hai:

```powershell
node ".github\skills\teardown\sims\build.mjs" azuma-live azuma-film
```

Kết quả nằm trong `teardown-out/dist/`.

Lần chạy đầu cần cài dependency của Teardown skill và Chromium:

```powershell
cd .github\skills\teardown
npm install
npx playwright install chromium
cd ..\..\..
```

## Tạo storyboard và video

Tạo ảnh đánh giá của các beat:

```powershell
node ".github\skills\teardown\sims\capture.mjs" azuma-film `
  --timeline azuma-film\timeline.json `
  --size 1600x900 --dpr 1.2 `
  --stills beats --cols 4 `
  --out teardown-out\azuma-beats.png
```

Render film im tiếng 240 giây:

```powershell
node ".github\skills\teardown\sims\capture.mjs" azuma-film `
  --to 240 --fps 60 `
  --size 1600x900 --dpr 1.2 `
  --out teardown-out\azuma-silent.mp4
```

Tạo nhạc procedural và ghép audio bằng `ffmpeg`:

```powershell
python ".github\skills\teardown\run_sfx.py" "azuma-film\score.py"
ffmpeg -y -i teardown-out\azuma-silent.mp4 -i teardown-out\azuma-score.wav `
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k `
  -shortest -movflags +faststart teardown-out\azuma-film.mp4
```

Sau render, tạo bảng review từ video đã mã hóa:

```powershell
node ".github\skills\teardown\sheet.mjs" `
  --video teardown-out\azuma-film.mp4 `
  --timeline azuma-film\timeline.json
```

Tại môi trường Windows nếu `ffmpeg` hoặc `ffprobe` không có trong `PATH`, đặt đường dẫn thực tế của từng executable bằng biến môi trường `FFMPEG` hoặc thêm thư mục chứa chúng vào `PATH`.

## Quy trình review

Luôn xem film theo sheet, không đánh giá mô hình chỉ qua một khung hình:

1. Render `--stills beats` để xem đủ 10 beat.
2. Kiểm tra cắt cúp, va chạm, framing, nhãn, nguồn dữ liệu và panel.
3. Cô lập từng transition hoặc camera gần bằng `--stills every:0.2` hoặc `--still <thời-gian>`.
4. Sửa geometry và dữ liệu hiển thị, build lại, rồi render sheet mới.
5. Sau khi video hoàn chỉnh, dùng `sheet.mjs` để kiểm tra đúng nội dung đã được ffmpeg mã hóa.

Tiêu chí review:

- Khung nhìn có điểm nhìn chính rõ ràng.
- Bộ phận di động không xuyên qua bộ phận khác.
- Gauge khớp với trạng thái pose và master state.
- Nhãn không che bộ phận quan trọng.
- Cutaway và exploded view có thể đọc trên màn hình hẹp.
- Nội dung schematic không bị trình bày như thông số xác thực.

## Nguồn nghiên cứu

Các tài liệu nguồn nằm trong `docs/`:

- MTU 12V1600 Rail specification
- Hitachi Class 800/801 development
- MTU UK/Ireland rail projects
- Hitachi 800/802 order table
- LNER Azuma seat and coach information

Tóm tắt trích xuất, bảng, figure, dữ liệu số và ghi chú phần thiếu nằm trong `research/`. Ảnh tham chiếu nằm trong `images/`.

## Sơ lược cách làm

1. **Thu thập dữ liệu**
   - Tìm và đọc các PDF trong `docs/`.
   - Trích xuất thông tin kỹ thuật, bảng, figure, kích thước và bảng ghế.
   - Đọc ảnh trong `images/` để tham khảo hình dáng, tỷ lệ, màu sơn và bố cục toa tàu.

2. **Chuẩn hóa cơ sở kiến thức**
   - Gộp dữ liệu trùng nhau vào `research/azuma_model_database.json`.
   - Tách các giá trị cần dùng cho animation vào `research/simulation_parameters.json`.
   - Ghi rõ nguồn, trang tài liệu, độ tin cậy và phần dữ liệu còn thiếu.

3. **Xây dựng state và mô hình**
   - Dùng một state chung để điều khiển tốc độ, throttle, brake, RPM, bánh, pantograph và các chế độ hiển thị.
   - Dựng đoàn tàu, toa, nội thất, MTU powerpack, hệ truyền lực, bogie, pantograph và cabin bằng three.js.
   - Chỉ sử dụng thông số có trong nghiên cứu. Phần còn thiếu được thể hiện như hình minh họa hoặc schematic.

4. **Tạo giao diện và tour**
   - Chia simulator thành các chế độ exterior, interior, powerpack, traction, bogie, cabin và maintenance.
   - Tạo các panel kỹ thuật đọc dữ liệu trực tiếp từ state và cơ sở dữ liệu.
   - Thiết lập auto tour 240 giây với 10 beat trong `azuma-film/timeline.json`.

5. **Build trang live và trang film**
   - Build hai giao diện riêng: `azuma-live` để tương tác và `azuma-film` để quay.
   - Hai trang dùng chung source code mô hình, state và dữ liệu để tránh sai lệch.
   - Kết quả build là các trang HTML ngoại tuyến trong `teardown-out/dist/`.

6. **Quay và kiểm tra**
   - Render từng beat để xem framing, cutaway, nhãn và va chạm.
   - Sửa mô hình, camera hoặc panel, sau đó build và render lại.
   - Quay 240 giây ở 60 fps, ghép nhạc procedural đồng bộ timeline và kiểm tra video bằng encoded beat-sheet.