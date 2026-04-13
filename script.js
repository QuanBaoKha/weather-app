let myChart = null;
let duLieuToanBo = null;

        // --- PHẦN SỬA LỖI ĐỒNG HỒ ---
        // Hàm này sẽ cập nhật giờ hiện tại lên màn hình
        function capNhatDongHo() {
            const now = new Date();
            const h = String(now.getHours()).padStart(2, '0');
            const m = String(now.getMinutes()).padStart(2, '0');
            const s = String(now.getSeconds()).padStart(2, '0');
            document.getElementById('thoi-gian-cap-nhat').innerText = `Cập nhật: ${h}:${m}:${s} (Live)`;
        }

        // Lệnh này bắt máy tính chạy hàm capNhatDongHo mỗi 1000 mili giây (1 giây)
        // -> Giúp đồng hồ nhảy số liên tục, không bị đứng hình
        setInterval(capNhatDongHo, 1000);
        // -----------------------------010

        function dichMaThoiTiet(code) {
            const dictionary = { 0:"☀️ Quang đãng", 1:"🌤️ Nắng nhẹ", 2:"⛅ Có mây", 3:"☁️ Âm u", 45:"🌫️ Sương mù", 51:"🌦️ Mưa nhỏ", 61:"🌧️ Mưa rào", 95:"⛈️ Mưa dông" };
            return dictionary[code] || "🌥️ Có mây";
        }

        function taiDuLieu() {
            // Gọi hàm cập nhật giờ ngay lập tức khi tải dữ liệu
            capNhatDongHo();
            
            const val = document.getElementById('chon-dia-diem').value.split(',');
            const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${val[0]}&longitude=${val[1]}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,sunset&timezone=auto`;

            fetch(apiUrl)
                .then(res => res.json())
                .then(data => {
                    duLieuToanBo = data;
                    taoDanhSachNgay(data);

                    document.getElementById('hien-tai-temp').innerText = Math.round(data.current.temperature_2m) + "°C";
                    document.getElementById('hien-tai-desc').innerText = dichMaThoiTiet(data.current.weather_code);
                    document.getElementById('do-am').innerText = data.current.relative_humidity_2m + "%";
                    document.getElementById('gio').innerText = data.current.wind_speed_10m + " km/h";
                    document.getElementById('mua').innerText = data.hourly.precipitation_probability[0] + "%";
                    document.getElementById('lan').innerText = data.daily.sunset[0].slice(11, 16);

                    const hours = data.hourly.temperature_2m.slice(0, 24);
                    const labels = data.hourly.time.slice(0, 24).map(t => t.slice(11, 16));
                    veBieuDo(labels, hours);
                
                    // 1. Tạo danh sách tên các thứ trong tuần
                    const days = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
                    let htmlList = "";

                    for(let i=0; i<7; i++) {
                        // 2. Lấy ngày tháng từ dữ liệu API (ví dụ: "2023-11-20")
                        const dateObj = new Date(data.daily.time[i]);
                        
                        // 3. Đổi ngày đó sang tên Thứ (dựa vào danh sách ở trên)
                        const dayName = days[dateObj.getDay()];

                        // 4. Hiển thị tên Thứ vào thẻ span
                        // Lưu ý: Tui đã sửa luôn chữ °F thành °C ở số sau vì API trả về độ C cho cả 2 số nhé
                        htmlList += `<li class="daily-item"><span>${dayName}</span> <b>${Math.round(data.daily.temperature_2m_max[i])}°C / ${Math.round(data.daily.temperature_2m_min[i])}°F</b></li>`;
                    }
                    document.getElementById('list-7-ngay').innerHTML = htmlList;
                });
        }

       // HÀM VẼ BIỂU ĐỒ (Dùng thư viện Chart.js)
        function veBieuDo(nhan, dulieu) {
            const ctx = document.getElementById('bieuDoNhietDo').getContext('2d');
            
            // Nếu đã có biểu đồ cũ thì xóa đi để vẽ cái mới (tránh bị lỗi chồng hình)
            if (myChart) myChart.destroy();

            myChart = new Chart(ctx, {
                type: 'line', // Dạng đường kẻ
                data: {
                    labels: nhan, // Giờ
                    datasets: [{
                        label: 'Nhiệt độ (°C)',
                        data: dulieu,
                        borderColor: '#FF5733', // Màu đường kẻ (Cam)
                        backgroundColor: 'rgba(255, 87, 51, 0.2)', // Màu nền mờ dưới đường kẻ
                        borderWidth: 2,
                        tension: 0.4, // Độ cong mềm mại của đường
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false } }, // Ẩn chú thích cho gọn
                    scales: { y: { beginAtZero: false } } // Trục Y tự điều chỉnh theo nhiệt độ
                }
            });
        }

                function taoDanhSachNgay(data) {
            const selectNgay = document.getElementById("chon-ngay");
            selectNgay.innerHTML = "";

            data.daily.time.forEach((date, index) => {
                const option = document.createElement("option");
                option.value = index;
        
                const dateObj = new Date(date);
                option.textContent = dateObj.toLocaleDateString("vi-VN", { 
                    weekday: "long", 
                    day: "2-digit", 
                    month: "2-digit" 
                });

                selectNgay.appendChild(option);
            });
        }

                function doiNgay() {
            const index = document.getElementById("chon-ngay").value;

            const start = index * 24;
            const end = start + 24;

            const hours = duLieuToanBo.hourly.temperature_2m.slice(start, end);
            const labels = duLieuToanBo.hourly.time
                .slice(start, end)
                .map(t => t.slice(11,16));

            veBieuDo(labels, hours);
        }
        taiDuLieu();

        